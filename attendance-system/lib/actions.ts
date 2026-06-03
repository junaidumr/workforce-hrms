"use server";

import { revalidatePath } from "next/cache";
import { AttendanceStatus, NotificationType, SystemRole } from "@prisma/client";
import { hashPassword, requireRole, requireSession, employeeRecordId, verifyPassword } from "@/lib/auth";
import { canCreateRole, canManageEmployee, canReviewLeaveRequest } from "@/lib/permissions";
import { calcInclusiveDays, parseDateInput, attendanceDateFor, localDayBounds, todayAttendanceWhere } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  getSystemSettings,
  isCheckInLate,
  validatePasswordAgainstPolicy,
} from "@/lib/settings";

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function calcHours(checkIn: Date, checkOut: Date) {
  const diffMs = checkOut.getTime() - checkIn.getTime();
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

async function createNotification(
  employeeId: string,
  type: NotificationType,
  title: string,
  message: string
) {
  await prisma.notification.create({
    data: { employeeId, type, title, message },
  });
}

export async function checkInAction(ip?: string) {
  const session = await requireSession();
  const settings = await getSystemSettings();
  const now = new Date();
  const today = attendanceDateFor(now);
  const late = isCheckInLate(now, settings);

  const existing = await prisma.attendanceRecord.findFirst({
    where: todayAttendanceWhere(session.id),
  });

  if (existing?.checkInAt) {
    return { error: "Already checked in today" };
  }

  const record = existing
    ? await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          date: today,
          checkIn: formatTime(now),
          checkInAt: now,
          status: late ? AttendanceStatus.LATE : AttendanceStatus.ON_TIME,
          checkInIp: ip,
          location: session.systemRole === "EMPLOYEE" ? "Office" : undefined,
        },
      })
    : await prisma.attendanceRecord.create({
        data: {
          employeeId: session.id,
          date: today,
          checkIn: formatTime(now),
          checkInAt: now,
          status: late ? AttendanceStatus.LATE : AttendanceStatus.ON_TIME,
          checkInIp: ip,
          location: session.systemRole === "EMPLOYEE" ? "Office" : undefined,
        },
      });

  await prisma.auditLog.create({
    data: {
      employeeId: session.id,
      name: session.name,
      action: late ? "checked in late at" : "checked in at",
      time: formatTime(now),
      type: "CHECKIN",
    },
  });

  const self = await prisma.employee.findUnique({
    where: { id: session.id },
    select: { managerId: true },
  });

  if (late && self?.managerId) {
    const manager = await prisma.employee.findUnique({
      where: { id: self.managerId },
    });
    if (manager) {
      await createNotification(
        manager.id,
        NotificationType.LATE_ARRIVAL,
        "Late Arrival",
        `${session.name} checked in late at ${formatTime(now)}`
      );
    }
  }

  revalidatePath("/portal");
  revalidatePath("/portal/profile");
  revalidatePath("/portal/attendance");
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  revalidatePath("/employees");

  return { success: true, record, late };
}

export async function checkOutAction() {
  const session = await requireSession();
  const now = new Date();
  const today = attendanceDateFor(now);

  const record = await prisma.attendanceRecord.findFirst({
    where: todayAttendanceWhere(session.id),
  });

  if (!record?.checkInAt) {
    return { error: "Check in first before checking out" };
  }
  if (record.checkOutAt) {
    return { error: "Already checked out today" };
  }

  const hours = calcHours(record.checkInAt, now);

  await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: {
      date: today,
      checkOut: formatTime(now),
      checkOutAt: now,
      hours,
    },
  });

  await prisma.auditLog.create({
    data: {
      employeeId: session.id,
      name: session.name,
      action: "checked out at",
      time: formatTime(now),
      type: "CHECKIN",
    },
  });

  revalidatePath("/portal");
  revalidatePath("/portal/profile");
  revalidatePath("/portal/attendance");
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  revalidatePath("/employees");

  return { success: true, hours };
}

export async function applyLeaveAction(formData: FormData) {
  const session = await requireSession();
  const type = String(formData.get("type") ?? "Vacation");
  const reason = String(formData.get("reason") ?? "");
  const startStr = String(formData.get("startDate") ?? "");
  const endStr = String(formData.get("endDate") ?? "");

  if (!startStr || !endStr) {
    return { error: "Start and end dates are required" };
  }

  const startDate = parseDateInput(startStr);
  const endDate = parseDateInput(endStr);

  if (endDate < startDate) {
    return { error: "End date must be on or after start date" };
  }

  const days = calcInclusiveDays(startDate, endDate);
  const settings = await getSystemSettings();

  if (days > settings.maxLeaveDaysPerRequest) {
    return {
      error: `Leave requests cannot exceed ${settings.maxLeaveDaysPerRequest} days`,
    };
  }

  const request = await prisma.leaveRequest.create({
    data: {
      employeeId: session.id,
      type,
      reason,
      startDate,
      endDate,
      days,
    },
    include: { employee: { include: { department: true, manager: true } } },
  });

  await prisma.auditLog.create({
    data: {
      employeeId: session.isSuperAdmin ? undefined : session.id,
      name: session.name,
      action: "applied for leave",
      detail: `${type} (${days} days)`,
      dept: request.employee.department.name,
      type: "LEAVE",
    },
  });

  if (request.employee.manager) {
    await createNotification(
      request.employee.manager.id,
      NotificationType.LEAVE_REQUEST,
      "New Leave Request",
      `${session.name} requested ${type} (${days} days)`
    );
  } else if (request.employee.departmentId) {
    const deptManagers = await prisma.employee.findMany({
      where: {
        systemRole: SystemRole.MANAGER,
        departmentId: request.employee.departmentId,
      },
      select: { id: true },
    });
    for (const mgr of deptManagers) {
      await createNotification(
        mgr.id,
        NotificationType.LEAVE_REQUEST,
        "New Leave Request",
        `${session.name} requested ${type} (${days} days)`
      );
    }
  }

  revalidatePath("/portal");
  revalidatePath("/portal/leave");
  revalidatePath("/leave");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function reviewLeaveAction(
  requestId: string,
  approved: boolean,
  note?: string
) {
  const session = await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);

  const request = await prisma.leaveRequest.findUnique({
    where: { id: requestId },
    include: { employee: { include: { department: true } } },
  });

  if (!request) return { error: "Leave request not found" };

  if (!canReviewLeaveRequest(session, request.employee)) {
    return { error: "Not authorized to review this request" };
  }

  await prisma.leaveRequest.update({
    where: { id: requestId },
    data: {
      status: approved ? "APPROVED" : "REJECTED",
      reviewedById: employeeRecordId(session),
      reviewNote: note,
      stage: session.systemRole === "ADMIN" ? "FINANCE" : "HR_REVIEW",
    },
  });

  await createNotification(
    request.employeeId,
    approved ? NotificationType.LEAVE_APPROVED : NotificationType.LEAVE_REJECTED,
    approved ? "Leave Approved" : "Leave Rejected",
    approved
      ? `Your ${request.type} request was approved`
      : `Your ${request.type} request was rejected${note ? `: ${note}` : ""}`
  );

  revalidatePath("/leave");
  revalidatePath("/portal/leave");

  return { success: true };
}

export async function createUserAction(formData: FormData) {
  const session = await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const targetRole = formData.get("systemRole") as SystemRole;
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "Employee").trim();
  const departmentId = String(formData.get("departmentId") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const employmentType = String(formData.get("employmentType") ?? "Full-Time").trim();
  const photo = String(formData.get("photo") ?? "").trim();
  const joinedAtStr = String(formData.get("joinedAt") ?? "").trim();
  const sendWelcome = formData.get("sendWelcome") === "true";
  const annualLeaveOverride = String(formData.get("annualLeaveDays") ?? "").trim();
  const sickLeaveOverride = String(formData.get("sickLeaveDays") ?? "").trim();

  if (!canCreateRole(session, targetRole)) {
    return { error: "You cannot create this role" };
  }

  if (!name || !email || !password || !departmentId || !role) {
    return { error: "All required fields must be filled" };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Invalid email address" };
  }

  const settings = await getSystemSettings();
  const passwordError = validatePasswordAgainstPolicy(password, settings);
  if (passwordError) return { error: passwordError };

  const department = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!department) {
    return { error: "Please select a valid department" };
  }

  const existing = await prisma.employee.findUnique({ where: { email } });
  if (existing) return { error: "Email already exists" };

  const id = String(Date.now()).slice(-6);
  let managerId =
    targetRole === "EMPLOYEE"
      ? session.systemRole === "MANAGER"
        ? session.id
        : String(formData.get("managerId") ?? "") || null
      : null;

  if (managerId) {
    const manager = await prisma.employee.findUnique({
      where: { id: managerId },
      select: { systemRole: true, departmentId: true },
    });
    if (!manager || manager.systemRole !== SystemRole.MANAGER) {
      return { error: "Invalid manager selected" };
    }
    if (manager.departmentId !== departmentId) {
      return { error: "Manager must belong to the selected department" };
    }
  }

  const joinedAt = joinedAtStr ? parseDateInput(joinedAtStr) : new Date();

  const annualLeaveDays = annualLeaveOverride
    ? Number(annualLeaveOverride)
    : settings.defaultAnnualLeaveDays;
  const sickLeaveDays = sickLeaveOverride
    ? Number(sickLeaveOverride)
    : settings.defaultSickLeaveDays;

  if (
    targetRole === "EMPLOYEE" &&
    (Number.isNaN(annualLeaveDays) ||
      Number.isNaN(sickLeaveDays) ||
      annualLeaveDays < 0 ||
      sickLeaveDays < 0 ||
      annualLeaveDays > 365 ||
      sickLeaveDays > 365)
  ) {
    return { error: "Leave balances must be between 0 and 365 days" };
  }

  const employee = await prisma.employee.create({
    data: {
      id,
      name,
      email,
      role,
      passwordHash: await hashPassword(password),
      systemRole: targetRole,
      departmentId,
      managerId,
      phone: phone || null,
      address: address || null,
      location: location || null,
      employmentType: employmentType || "Full-Time",
      photo: photo || null,
      joinedAt,
      leaveBalances:
        targetRole === "EMPLOYEE"
          ? {
              create: [
                { type: "Annual Leave", used: 0, total: annualLeaveDays },
                { type: "Sick Leave", used: 0, total: sickLeaveDays },
              ],
            }
          : undefined,
    },
  });

  if (sendWelcome && targetRole === "EMPLOYEE") {
    await prisma.notification.create({
      data: {
        employeeId: employee.id,
        type: NotificationType.SYSTEM,
        title: "Welcome to WorkForce HRMS",
        message: `Hi ${name.split(" ")[0]}, your account has been created. Sign in with ${email} and your temporary password, then update your profile.`,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      employeeId: employeeRecordId(session),
      name: session.name,
      action: `created ${targetRole.toLowerCase()}`,
      detail: `${employee.name} · ${department.name}`,
      dept: department.name,
      type: "USER",
    },
  });

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  return { success: true, id: employee.id };
}

export async function addRemarkAction(employeeId: string, content: string) {
  const session = await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) return { error: "Employee not found" };

  if (!canManageEmployee(session, employee)) {
    return { error: "Not authorized" };
  }

  if (session.isSuperAdmin) {
    await prisma.auditLog.create({
      data: {
        name: session.name,
        action: "added remark",
        detail: content.slice(0, 120),
        type: "USER",
      },
    });
  } else {
    await prisma.employeeRemark.create({
      data: { employeeId, authorId: session.id, content },
    });
  }

  await createNotification(
    employeeId,
    NotificationType.SYSTEM,
    "Manager Remark",
    content.slice(0, 120)
  );

  revalidatePath("/employees");
  return { success: true };
}

export async function updateProfileAction(formData: FormData) {
  const session = await requireSession();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const photo = String(formData.get("photo") ?? "").trim();

  await prisma.employee.update({
    where: { id: session.id },
    data: {
      phone: phone || null,
      address: address || null,
      location: location || null,
      photo: photo || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      employeeId: session.id,
      name: session.name,
      action: "updated profile",
      type: "USER",
    },
  });

  revalidatePath("/portal/profile");
  revalidatePath("/portal");
  return { success: true };
}

export async function changePasswordAction(currentPassword: string, newPassword: string) {
  const session = await requireSession();
  if (session.isSuperAdmin) {
    return { error: "Password change is not available for this account type" };
  }

  const employee = await prisma.employee.findUnique({ where: { id: session.id } });
  if (!employee) return { error: "Account not found" };

  if (!(await verifyPassword(currentPassword, employee.passwordHash))) {
    return { error: "Current password is incorrect" };
  }

  const settings = await getSystemSettings();
  const policyError = validatePasswordAgainstPolicy(newPassword, settings);
  if (policyError) return { error: policyError };

  if (currentPassword === newPassword) {
    return { error: "New password must be different from current password" };
  }

  await prisma.employee.update({
    where: { id: session.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });

  await prisma.auditLog.create({
    data: {
      employeeId: session.id,
      name: session.name,
      action: "changed password",
      type: "AUTH",
    },
  });

  revalidatePath("/portal/profile");
  return { success: true };
}

export async function markNotificationRead(id: string) {
  const session = await requireSession();
  await prisma.notification.updateMany({
    where: { id, employeeId: session.id },
    data: { read: true },
  });
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteUserAction(employeeId: string) {
  const session = await requireRole([SystemRole.ADMIN]);
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) return { error: "Not found" };
  if (employee.systemRole === "ADMIN") return { error: "Cannot delete admin" };

  await prisma.employee.delete({ where: { id: employeeId } });
  revalidatePath("/employees");
  return { success: true };
}

export async function broadcastMessageAction(title: string, message: string) {
  const session = await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);

  if (!title.trim() || !message.trim()) {
    return { error: "Title and message are required" };
  }

  const employees =
    session.systemRole === "ADMIN"
      ? await prisma.employee.findMany({
          where: { systemRole: SystemRole.EMPLOYEE },
          select: { id: true },
        })
      : await prisma.employee.findMany({
          where: { managerId: session.id },
          select: { id: true },
        });

  if (employees.length === 0) {
    return { error: "No employees to notify" };
  }

  await prisma.notification.createMany({
    data: employees.map((emp) => ({
      employeeId: emp.id,
      type: NotificationType.SYSTEM,
      title: title.trim(),
      message: message.trim(),
    })),
  });

  await prisma.auditLog.create({
    data: {
      employeeId: employeeRecordId(session),
      name: session.name,
      action: "broadcast message",
      detail: title.trim(),
      type: "ALERT",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/portal");

  return { success: true, count: employees.length };
}

export async function generateReportAction() {
  const session = await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);

  const teamIds =
    session.systemRole === "MANAGER"
      ? (
          await prisma.employee.findMany({
            where: { managerId: session.id },
            select: { id: true },
          })
        ).map((e) => e.id)
      : null;

  const records = await prisma.attendanceRecord.findMany({
    where: teamIds ? { employeeId: { in: teamIds } } : undefined,
    include: {
      employee: { include: { department: true } },
    },
    orderBy: [{ date: "desc" }, { employee: { name: "asc" } }],
  });

  const header = "Date,Employee,Department,Check In,Check Out,Status,Hours\n";
  const rows = records
    .map((r) =>
      [
        r.date.toISOString().split("T")[0],
        `"${r.employee.name}"`,
        `"${r.employee.department.name}"`,
        r.checkIn ?? "",
        r.checkOut ?? "",
        r.status,
        r.hours,
      ].join(",")
    )
    .join("\n");

  const date = new Date().toISOString().split("T")[0];

  return {
    success: true,
    csv: header + rows,
    filename: `attendance-report-${date}.csv`,
  };
}
