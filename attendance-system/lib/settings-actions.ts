"use server";

import { revalidatePath } from "next/cache";
import { AuditType, SystemRole } from "@prisma/client";
import { requireRole, employeeRecordId } from "@/lib/auth";
import { parseDateInput } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { getSystemSettings } from "@/lib/settings";

async function logSettingsChange(session: Awaited<ReturnType<typeof requireRole>>, action: string, detail?: string) {
  await prisma.auditLog.create({
    data: {
      employeeId: employeeRecordId(session),
      name: session.name,
      action,
      detail,
      type: AuditType.USER,
    },
  });
}

export async function updateCompanyProfileAction(data: {
  companyName: string;
  companyAddress?: string;
  companyLogoUrl?: string;
}) {
  const session = await requireRole([SystemRole.ADMIN]);
  const companyName = data.companyName.trim();
  if (!companyName) return { error: "Company name is required" };

  await prisma.systemSettings.update({
    where: { id: "default" },
    data: {
      companyName,
      companyAddress: data.companyAddress?.trim() || null,
      companyLogoUrl: data.companyLogoUrl?.trim() || null,
    },
  });

  await logSettingsChange(session, "updated company profile", companyName);
  revalidatePath("/settings");
  return { success: true };
}

export async function updateWorkHoursAction(data: {
  timezone: string;
  workStartHour: number;
  workStartMinute: number;
  workEndHour: number;
  workEndMinute: number;
  lateGraceMinutes: number;
}) {
  const session = await requireRole([SystemRole.ADMIN]);

  if (data.workStartHour < 0 || data.workStartHour > 23 || data.workEndHour < 0 || data.workEndHour > 23) {
    return { error: "Hours must be between 0 and 23" };
  }
  if (data.lateGraceMinutes < 0 || data.lateGraceMinutes > 120) {
    return { error: "Grace period must be 0–120 minutes" };
  }

  await prisma.systemSettings.update({
    where: { id: "default" },
    data: {
      timezone: data.timezone.trim() || "UTC",
      workStartHour: data.workStartHour,
      workStartMinute: data.workStartMinute,
      workEndHour: data.workEndHour,
      workEndMinute: data.workEndMinute,
      lateGraceMinutes: data.lateGraceMinutes,
    },
  });

  await logSettingsChange(session, "updated work hours");
  revalidatePath("/settings");
  return { success: true };
}

export async function addHolidayAction(data: { name: string; date: string; isRecurring: boolean }) {
  const session = await requireRole([SystemRole.ADMIN]);
  const name = data.name.trim();
  if (!name) return { error: "Holiday name is required" };

  const date = parseDateInput(data.date);
  if (!date) return { error: "Invalid date" };

  await prisma.holiday.create({
    data: { name, date, isRecurring: data.isRecurring },
  });

  await logSettingsChange(session, "added holiday", name);
  revalidatePath("/settings");
  return { success: true };
}

export async function deleteHolidayAction(holidayId: string) {
  const session = await requireRole([SystemRole.ADMIN]);
  await prisma.holiday.delete({ where: { id: holidayId } });
  await logSettingsChange(session, "removed holiday");
  revalidatePath("/settings");
  return { success: true };
}

export async function updateNotificationSettingsAction(data: {
  emailAlertsEnabled: boolean;
  emailOnLeaveRequest: boolean;
  emailOnLateArrival: boolean;
  emailOnLeaveApproved: boolean;
  smsRemindersEnabled: boolean;
  smsReminderMinutesBefore: number;
}) {
  const session = await requireRole([SystemRole.ADMIN]);

  if (data.smsReminderMinutesBefore < 5 || data.smsReminderMinutesBefore > 180) {
    return { error: "SMS reminder must be 5–180 minutes before shift" };
  }

  await prisma.systemSettings.update({
    where: { id: "default" },
    data,
  });

  await logSettingsChange(session, "updated notification settings");
  revalidatePath("/settings");
  return { success: true };
}

export async function updatePasswordPolicyAction(data: {
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  sessionTimeoutMinutes: number;
}) {
  const session = await requireRole([SystemRole.ADMIN]);

  if (data.passwordMinLength < 6 || data.passwordMinLength > 32) {
    return { error: "Minimum length must be 6–32" };
  }
  if (data.sessionTimeoutMinutes < 30 || data.sessionTimeoutMinutes > 1440) {
    return { error: "Session timeout must be 30–1440 minutes" };
  }

  await prisma.systemSettings.update({
    where: { id: "default" },
    data,
  });

  await logSettingsChange(session, "updated password policy");
  revalidatePath("/settings");
  return { success: true };
}

export async function updateSecuritySettingsAction(data: { require2faForAdmins: boolean }) {
  const session = await requireRole([SystemRole.ADMIN]);

  await prisma.systemSettings.update({
    where: { id: "default" },
    data: { require2faForAdmins: data.require2faForAdmins },
  });

  await logSettingsChange(
    session,
    data.require2faForAdmins ? "enabled 2FA for admins" : "disabled 2FA for admins"
  );
  revalidatePath("/settings");
  return { success: true };
}

export async function updateAdvancedSettingsAction(data: {
  allowRemoteCheckIn: boolean;
  autoMarkAbsentAfterHours: number;
  maxLeaveDaysPerRequest: number;
  defaultAnnualLeaveDays: number;
  defaultSickLeaveDays: number;
  auditLogRetentionDays: number;
  webhookUrl?: string;
}) {
  const session = await requireRole([SystemRole.ADMIN]);

  if (data.maxLeaveDaysPerRequest < 1 || data.maxLeaveDaysPerRequest > 365) {
    return { error: "Max leave days must be 1–365" };
  }
  if (data.auditLogRetentionDays < 7 || data.auditLogRetentionDays > 3650) {
    return { error: "Retention must be 7–3650 days" };
  }

  await prisma.systemSettings.update({
    where: { id: "default" },
    data: {
      allowRemoteCheckIn: data.allowRemoteCheckIn,
      autoMarkAbsentAfterHours: data.autoMarkAbsentAfterHours,
      maxLeaveDaysPerRequest: data.maxLeaveDaysPerRequest,
      defaultAnnualLeaveDays: data.defaultAnnualLeaveDays,
      defaultSickLeaveDays: data.defaultSickLeaveDays,
      auditLogRetentionDays: data.auditLogRetentionDays,
      webhookUrl: data.webhookUrl?.trim() || null,
    },
  });

  await logSettingsChange(session, "updated advanced settings");
  revalidatePath("/settings");
  return { success: true };
}

export async function purgeOldAuditLogsAction() {
  const session = await requireRole([SystemRole.ADMIN]);
  const settings = await getSystemSettings();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - settings.auditLogRetentionDays);

  const result = await prisma.auditLog.deleteMany({
    where: { createdAt: { lt: cutoff } },
  });

  await logSettingsChange(session, "purged old audit logs", `${result.count} records`);
  revalidatePath("/settings");
  return { success: true, count: result.count };
}

export async function exportSettingsAction() {
  await requireRole([SystemRole.ADMIN]);
  const settings = await getSystemSettings();
  const holidays = await prisma.holiday.findMany({ orderBy: { date: "asc" } });

  const payload = {
    exportedAt: new Date().toISOString(),
    settings: { ...settings, updatedAt: settings.updatedAt.toISOString() },
    holidays: holidays.map((h) => ({
      ...h,
      date: h.date.toISOString().split("T")[0],
      createdAt: h.createdAt.toISOString(),
    })),
  };

  return {
    success: true,
    json: JSON.stringify(payload, null, 2),
    filename: `hrms-settings-${new Date().toISOString().split("T")[0]}.json`,
  };
}
