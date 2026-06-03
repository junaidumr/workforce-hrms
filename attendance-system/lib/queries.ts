import { getCreateUserDefaults, getSystemSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { getSession, requireSession } from "@/lib/auth";
import { getTeamEmployeeIds, getLeaveRequestWhere } from "@/lib/permissions";
import {
  formatDateOnly,
  formatDateRange,
  parseDateInput,
  attendanceDateFor,
  startOfLocalMonth,
  todayAttendanceWhere,
  localDayBounds,
} from "@/lib/dates";
import {
  type AttendanceFilters,
  type AttendanceRecordRow,
  type AttendanceSort,
  formatAttendanceDateLabel,
} from "@/lib/attendance-filters";
import { localTodayString } from "@/lib/dates";
import {
  AttendanceStatus,
  EmployeeStatus,
  LeaveStatus,
  SystemRole,
} from "@prisma/client";

function formatStatus(status: EmployeeStatus): "Active" | "On Leave" {
  return status === EmployeeStatus.ACTIVE ? "Active" : "On Leave";
}

function formatAttendanceStatus(status: AttendanceStatus): "On-Time" | "Late" | "Absent" {
  switch (status) {
    case AttendanceStatus.ON_TIME:
      return "On-Time";
    case AttendanceStatus.LATE:
      return "Late";
    case AttendanceStatus.ABSENT:
      return "Absent";
  }
}

function formatAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  return {
    id: session.id,
    name: session.name,
    firstName: session.name.split(" ")[0],
    photo: session.photo,
    role: session.jobTitle,
    systemRole: session.systemRole,
    departmentId: session.departmentId,
    isSuperAdmin: session.isSuperAdmin,
  };
}

export async function getCreateUserFormDefaults() {
  const settings = await getSystemSettings();
  return getCreateUserDefaults(settings);
}

export async function getEmployees() {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);

  const where =
    teamIds === null
      ? {}
      : session.systemRole === "EMPLOYEE"
        ? { id: session.id }
        : { OR: [{ id: session.id }, { id: { in: teamIds } }] };

  const employees = await prisma.employee.findMany({
    where,
    include: {
      department: true,
      manager: { select: { name: true } },
      attendance: {
        where: {
          OR: [
            { date: attendanceDateFor() },
            {
              checkInAt: {
                gte: localDayBounds().start,
                lt: localDayBounds().end,
              },
            },
          ],
        },
        take: 1,
        select: { status: true, checkIn: true, hours: true, isRemote: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return employees.map((emp) => {
    const todayRecord = emp.attendance[0];
    const attendanceToday = todayRecord
      ? formatAttendanceStatus(todayRecord.status)
      : ("Absent" as const);

    return {
      id: emp.id,
      name: emp.name,
      role: emp.role,
      department: emp.department.name,
      departmentId: emp.departmentId,
      status: formatStatus(emp.status),
      email: emp.email,
      photo: emp.photo ?? "",
      phone: emp.phone ?? "",
      address: emp.address ?? "",
      location: emp.location ?? "",
      manager: emp.manager?.name ?? "—",
      managerId: emp.managerId,
      systemRole: emp.systemRole,
      joinedAt: emp.joinedAt
        ? emp.joinedAt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
      : "—",
      joinedAtRaw: emp.joinedAt?.toISOString() ?? "",
      employmentType: emp.employmentType,
      performanceScore: emp.performanceScore,
      attendanceToday,
      checkInToday: todayRecord?.checkIn ?? null,
      hoursToday: todayRecord?.hours ?? null,
      isRemoteToday: todayRecord?.isRemote ?? false,
    };
  });
}

export async function getDepartments() {
  return prisma.department.findMany({ orderBy: { name: "asc" } });
}

export async function getManagers() {
  const session = await requireSession();
  if (session.systemRole !== "ADMIN") return [];

  return prisma.employee.findMany({
    where: { systemRole: SystemRole.MANAGER },
    select: { id: true, name: true, departmentId: true },
    orderBy: { name: "asc" },
  });
}

export async function getNotifications(limit = 8) {
  const session = await requireSession();
  if (session.isSuperAdmin) return [];

  return prisma.notification.findMany({
    where: { employeeId: session.id },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadNotificationCount() {
  const session = await requireSession();
  if (session.isSuperAdmin) return 0;

  return prisma.notification.count({
    where: { employeeId: session.id, read: false },
  });
}

export async function getDashboardStats() {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);
  const employeeWhere = teamIds === null ? {} : { id: { in: teamIds } };

  const today = attendanceDateFor();
  const yesterday = attendanceDateFor(new Date(Date.now() - 86400000));

  const [totalWorkforce, onLeave, todayAttendance, yesterdayAttendance, pendingLeaves] =
    await Promise.all([
      prisma.employee.count({ where: employeeWhere }),
      prisma.employee.count({
        where: { ...employeeWhere, status: EmployeeStatus.ON_LEAVE },
      }),
      prisma.attendanceRecord.findMany({
        where: {
          date: today,
          ...(teamIds ? { employeeId: { in: teamIds } } : {}),
        },
        select: { status: true },
      }),
      prisma.attendanceRecord.findMany({
        where: {
          date: yesterday,
          ...(teamIds ? { employeeId: { in: teamIds } } : {}),
        },
        select: { status: true },
      }),
      prisma.leaveRequest.count({
        where: {
          status: LeaveStatus.PENDING,
          ...(teamIds
            ? { employee: { id: { in: teamIds } } }
            : session.systemRole === "MANAGER"
              ? { employee: { managerId: session.id } }
              : {}),
        },
      }),
    ]);

  const activeToday = todayAttendance.filter((r) => r.status !== AttendanceStatus.ABSENT).length;
  const activeYesterday = yesterdayAttendance.filter(
    (r) => r.status !== AttendanceStatus.ABSENT
  ).length;
  const tardy = todayAttendance.filter((r) => r.status === AttendanceStatus.LATE).length;
  const activePct = totalWorkforce > 0 ? ((activeToday / totalWorkforce) * 100).toFixed(1) : "0";

  const activeDelta = activeToday - activeYesterday;
  const activeTrend =
    activeYesterday > 0
      ? `${activeDelta >= 0 ? "+" : ""}${((activeDelta / activeYesterday) * 100).toFixed(1)}%`
      : activeDelta > 0
        ? "+100%"
        : "0%";

  return {
    totalWorkforce: totalWorkforce.toLocaleString(),
    totalWorkforceNum: totalWorkforce,
    activeToday: activeToday.toLocaleString(),
    activeTodayNum: activeToday,
    activePct: `${activePct}%`,
    activePctNum: Number(activePct),
    offDuty: onLeave.toLocaleString(),
    offDutyNum: onLeave,
    tardy: tardy.toLocaleString(),
    tardyNum: tardy,
    pendingLeaves,
    activeTrend,
    activeTrendUp: activeDelta >= 0,
    workforceTrend: "+2.4%",
    workforceTrendUp: true,
    offDutyTrend: onLeave > 0 ? `${onLeave} on leave` : "All available",
    offDutyTrendUp: false,
    tardyTrend: tardy > 0 ? `${tardy} today` : "None today",
  };
}

export async function getDashboardAttendanceTrend(days = 30) {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);
  const employeeWhere = teamIds === null ? {} : { id: { in: teamIds } };

  const totalEmployees = await prisma.employee.count({ where: employeeWhere });
  if (totalEmployees === 0) {
    return { points: [] as { date: string; label: string; pct: number; present: number }[], totalEmployees: 0 };
  }

  const end = attendanceDateFor();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days + 1);

  const records = await prisma.attendanceRecord.findMany({
    where: {
      date: { gte: start, lte: end },
      ...(teamIds ? { employeeId: { in: teamIds } } : {}),
    },
    select: { date: true, status: true },
  });

  const presentByDay = new Map<string, number>();
  for (const r of records) {
    if (r.status === AttendanceStatus.ABSENT) continue;
    const key = formatDateOnly(r.date);
    presentByDay.set(key, (presentByDay.get(key) ?? 0) + 1);
  }

  const points: { date: string; label: string; pct: number; present: number }[] = [];
  const cursor = new Date(start);

  while (cursor <= end) {
    const key = formatDateOnly(cursor);
    const present = presentByDay.get(key) ?? 0;
    const pct = Math.round((present / totalEmployees) * 100);
    points.push({
      date: key,
      label: cursor.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      pct,
      present,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return { points, totalEmployees };
}

export async function getRecentLateArrivals(limit = 5) {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);
  const today = attendanceDateFor();

  const records = await prisma.attendanceRecord.findMany({
    where: {
      date: today,
      status: AttendanceStatus.LATE,
      ...(teamIds ? { employeeId: { in: teamIds } } : {}),
    },
    include: {
      employee: { select: { name: true, photo: true, department: { select: { name: true } } } },
    },
    orderBy: { checkInAt: "desc" },
    take: limit,
  });

  return records.map((r) => ({
    name: r.employee.name,
    photo: r.employee.photo ?? "",
    department: r.employee.department.name,
    checkIn: r.checkIn ?? "—",
  }));
}

export async function getDepartmentPresence() {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);

  const departments = await prisma.department.findMany({
    where:
      session.systemRole === "ADMIN"
        ? undefined
        : session.systemRole === "MANAGER"
          ? { employees: { some: { managerId: session.id } } }
          : { employees: { some: { id: session.id } } },
    include: {
      employees: {
        where: teamIds ? { id: { in: teamIds } } : undefined,
        include: { attendance: { where: { date: attendanceDateFor() } } },
      },
    },
  });

  return departments
    .map((dept) => {
      const total = dept.employees.length;
      const present = dept.employees.filter((emp) =>
        emp.attendance.some((a) => a.status !== AttendanceStatus.ABSENT)
      ).length;
      const late = dept.employees.filter((emp) =>
        emp.attendance.some((a) => a.status === AttendanceStatus.LATE)
      ).length;
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      return {
        id: dept.id,
        name: dept.name,
        pct,
        count: `${present}/${total}`,
        present,
        total,
        late,
      };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.pct - a.pct);
}

export async function getAuditLogWithPhotos(limit = 10) {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);

  const logs = await prisma.auditLog.findMany({
    where:
      teamIds === null
        ? undefined
        : { OR: [{ employeeId: { in: teamIds } }, { employeeId: null }] },
    include: { employee: { select: { photo: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return logs.map((entry) => ({
    name: entry.name ?? "Unknown",
    action: entry.action,
    time: entry.time ?? undefined,
    detail: entry.detail ?? undefined,
    dept: entry.dept ?? "",
    ago: formatAgo(entry.createdAt),
    type: entry.type.toLowerCase() as "checkin" | "leave" | "alert" | "auth" | "user",
    photo: entry.employee?.photo ?? "",
  }));
}

export async function getAttendancePageData(filters: AttendanceFilters = {}) {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);

  const today = localTodayString();
  const dateFrom = filters.dateFrom ?? today;
  const dateTo = filters.dateTo ?? dateFrom;
  const departmentId = filters.departmentId ?? "all";
  const statusFilter = filters.status ?? "all";
  const search = filters.search?.trim() ?? "";
  const remoteOnly = filters.remoteOnly ?? false;
  const sort = filters.sort ?? "name";
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;

  const startDate = parseDateInput(dateFrom);
  const endDate = parseDateInput(dateTo);
  const isSingleDay = dateFrom === dateTo;

  if (endDate < startDate) {
    return emptyAttendancePageData(dateFrom, dateTo, "End date must be on or after start date");
  }

  const employeeScope =
    teamIds === null
      ? { systemRole: SystemRole.EMPLOYEE, status: EmployeeStatus.ACTIVE }
      : {
          id: { in: teamIds },
          systemRole: SystemRole.EMPLOYEE,
          status: EmployeeStatus.ACTIVE,
        };

  const employeeWhere = {
    ...employeeScope,
    ...(departmentId !== "all" ? { departmentId } : {}),
    ...(search ? { name: { contains: search, mode: "insensitive" as const } } : {}),
  };

  const recordDateFilter = isSingleDay
    ? { date: startDate }
    : { date: { gte: startDate, lte: endDate } };

  const employeeFilter = teamIds ? { employeeId: { in: teamIds } } : {};

  const [employees, rawRecords, activityLogs, departments] = await Promise.all([
    isSingleDay
      ? prisma.employee.findMany({
          where: employeeWhere,
          include: { department: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.attendanceRecord.findMany({
      where: {
        ...recordDateFilter,
        ...employeeFilter,
        ...(remoteOnly ? { isRemote: true } : {}),
        employee: {
          systemRole: SystemRole.EMPLOYEE,
          ...(departmentId !== "all" ? { departmentId } : {}),
          ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        },
      },
      include: { employee: { include: { department: true } } },
    }),
    prisma.auditLog.findMany({
      where: {
        type: { in: ["CHECKIN", "ALERT"] },
        ...(teamIds ? { employeeId: { in: teamIds } } : {}),
        createdAt: isSingleDay
          ? {
              gte: startDate,
              lt: new Date(startDate.getTime() + 86400000),
            }
          : { gte: startDate, lte: new Date(endDate.getTime() + 86400000) },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  let allRows: AttendanceRecordRow[] = [];

  if (isSingleDay) {
    const recordByEmployee = new Map(rawRecords.map((r) => [r.employeeId, r]));

    allRows = employees.map((emp) => {
      const record = recordByEmployee.get(emp.id);
      if (record) {
        return mapAttendanceRow(record, formatDateOnly(record.date));
      }
      return {
        id: `absent-${emp.id}`,
        employeeId: emp.id,
        name: emp.name,
        dept: emp.department.name,
        deptId: emp.departmentId,
        checkIn: "—",
        checkOut: "—",
        status: "Absent" as const,
        hours: "00:00",
        photo: emp.photo ?? "",
        date: dateFrom,
        isRemote: false,
      };
    });
  } else {
    allRows = rawRecords.map((r) => mapAttendanceRow(r, formatDateOnly(r.date)));
  }

  if (statusFilter !== "all") {
    allRows = allRows.filter((row) => matchesStatusFilter(row, statusFilter));
  }

  if (remoteOnly && isSingleDay) {
    allRows = allRows.filter((row) => row.isRemote);
  }

  allRows = sortAttendanceRows(allRows, sort);

  const totalRows = allRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, totalPages);
  const records = allRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const statusCounts = countStatuses(allRows);
  const attendanceRate =
    isSingleDay && allRows.length > 0
      ? Math.round(((statusCounts.present + statusCounts.late) / allRows.length) * 100)
      : null;

  return {
    filters: {
      dateFrom,
      dateTo,
      departmentId,
      status: statusFilter,
      search,
      remoteOnly,
      sort,
      page: safePage,
      pageSize,
    },
    dateLabel: formatAttendanceDateLabel(dateFrom, dateTo),
    isSingleDay,
    departments: departments.map((d) => ({ id: d.id, name: d.name })),
    records,
    exportRows: allRows,
    totalRows,
    totalPages,
    activityStream: activityLogs.map((item) => ({
      name: item.name ?? "Unknown",
      action: item.action,
      time: item.time ?? formatAgo(item.createdAt),
      location: item.dept ?? "",
      variant: item.type === "ALERT" ? ("destructive" as const) : ("default" as const),
    })),
    summary: [
      { label: "Present", value: String(statusCounts.present), filter: "present" as const, className: "text-chart-1" },
      { label: "Late", value: String(statusCounts.late), filter: "late" as const, className: "text-chart-4" },
      { label: "Absent", value: String(statusCounts.absent), filter: "absent" as const, className: "text-destructive" },
      { label: "Remote", value: String(statusCounts.remote), filter: "remote" as const, className: "text-primary" },
    ],
    activeNow: statusCounts.present + statusCounts.late,
    attendanceRate,
    error: null as string | null,
  };
}

function mapAttendanceRow(
  record: {
    id: string;
    employeeId: string;
    checkIn: string | null;
    checkOut: string | null;
    status: AttendanceStatus;
    hours: string;
    isRemote: boolean;
    location: string | null;
    employee: { name: string; photo: string | null; department: { name: string; id: string } };
  },
  date: string
): AttendanceRecordRow {
  return {
    id: record.id,
    employeeId: record.employeeId,
    name: record.employee.name,
    dept: record.employee.department.name,
    deptId: record.employee.department.id,
    checkIn: record.checkIn ?? "—",
    checkOut: record.checkOut ?? "—",
    status: formatAttendanceStatus(record.status),
    hours: record.hours,
    photo: record.employee.photo ?? "",
    date,
    isRemote: record.isRemote,
    location: record.location ?? undefined,
  };
}

function matchesStatusFilter(row: AttendanceRecordRow, filter: AttendanceFilters["status"]) {
  switch (filter) {
    case "present":
      return row.status === "On-Time" || row.status === "Late";
    case "absent":
      return row.status === "Absent";
    case "late":
      return row.status === "Late";
    case "on-time":
      return row.status === "On-Time";
    case "remote":
      return row.isRemote;
    default:
      return true;
  }
}

function sortAttendanceRows(rows: AttendanceRecordRow[], sort: AttendanceSort = "name") {
  const copy = [...rows];
  copy.sort((a, b) => {
    switch (sort) {
      case "check-in":
        return a.checkIn.localeCompare(b.checkIn);
      case "hours":
        return b.hours.localeCompare(a.hours);
      case "status":
        return a.status.localeCompare(b.status);
      case "date":
        return (a.date ?? "").localeCompare(b.date ?? "") || a.name.localeCompare(b.name);
      case "name":
      default:
        return a.name.localeCompare(b.name);
    }
  });
  return copy;
}

function countStatuses(rows: AttendanceRecordRow[]) {
  const counts = { present: 0, late: 0, absent: 0, remote: 0 };
  for (const row of rows) {
    if (row.status === "On-Time") counts.present += 1;
    if (row.status === "Late") {
      counts.present += 1;
      counts.late += 1;
    }
    if (row.status === "Absent") counts.absent += 1;
    if (row.isRemote) counts.remote += 1;
  }
  return counts;
}

function emptyAttendancePageData(dateFrom: string, dateTo: string, error: string) {
  return {
    filters: {
      dateFrom,
      dateTo,
      departmentId: "all",
      status: "all" as const,
      search: "",
      remoteOnly: false,
      sort: "name" as const,
      page: 1,
      pageSize: 20,
    },
    dateLabel: formatAttendanceDateLabel(dateFrom, dateTo),
    isSingleDay: dateFrom === dateTo,
    departments: [] as { id: string; name: string }[],
    records: [] as AttendanceRecordRow[],
    exportRows: [] as AttendanceRecordRow[],
    totalRows: 0,
    totalPages: 1,
    activityStream: [],
    summary: [
      { label: "Present", value: "0", filter: "present" as const, className: "text-chart-1" },
      { label: "Late", value: "0", filter: "late" as const, className: "text-chart-4" },
      { label: "Absent", value: "0", filter: "absent" as const, className: "text-destructive" },
      { label: "Remote", value: "0", filter: "remote" as const, className: "text-primary" },
    ],
    activeNow: 0,
    attendanceRate: null,
    error,
  };
}

export async function getLeavePageData() {
  const session = await requireSession();
  const leaveScope = getLeaveRequestWhere(session);
  const today = attendanceDateFor();

  const [pendingRequests, onLeaveCount, allRequests, policies, leaveByDept, allPendingCount] =
    await Promise.all([
      prisma.leaveRequest.findMany({
        where: { status: LeaveStatus.PENDING, ...leaveScope },
        include: { employee: { include: { department: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.employee.count({
        where: {
          status: EmployeeStatus.ON_LEAVE,
          ...(session.isSuperAdmin || session.systemRole === "ADMIN"
            ? {}
            : session.systemRole === "MANAGER"
              ? {
                  OR: [
                    { managerId: session.id },
                    ...(session.departmentId
                      ? [{ departmentId: session.departmentId, managerId: null }]
                      : []),
                  ],
                }
              : { id: session.id }),
        },
      }),
      prisma.leaveRequest.findMany({ where: leaveScope }),
      prisma.leavePolicy.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.leaveRequest.findMany({
        where: {
          status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
          startDate: { lte: today },
          endDate: { gte: today },
          ...leaveScope,
        },
        include: { employee: { include: { department: true } } },
      }),
      prisma.leaveRequest.count({ where: { status: LeaveStatus.PENDING } }),
    ]);

  const pendingCount = pendingRequests.length;
  const sickCount = allRequests.filter((r) => r.type === "Sick Leave").length;
  const medicalRate =
    allRequests.length > 0
      ? ((sickCount / allRequests.length) * 100).toFixed(1)
      : "0.0";

  const deptLeaveMap = new Map<string, number>();
  for (const req of leaveByDept) {
    const dept = req.employee.department.name;
    deptLeaveMap.set(dept, (deptLeaveMap.get(dept) ?? 0) + 1);
  }

  const leaveCalendar = Array.from(deptLeaveMap.entries()).map(([dept, count], i) => ({
    dept,
    count,
    color: ["bg-destructive", "bg-chart-1", "bg-chart-2", "bg-chart-4"][i % 4],
  }));

  const shortStaffed = [...leaveCalendar].sort((a, b) => b.count - a.count)[0];

  function formatStage(stage: string): string {
    return stage
      .split("_")
      .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
      .join(" ")
      .replace("Hr", "HR");
  }

  function formatDuration(start: Date, end: Date): string {
    return formatDateRange(start, end);
  }

  return {
    stats: {
      onLeave: String(onLeaveCount),
      pendingApprovals: String(pendingCount),
      medicalRate: `${medicalRate}%`,
      shortStaffed: shortStaffed?.dept ?? "—",
    },
    pendingCount,
    totalPendingInSystem: allPendingCount,
    isSuperAdmin: session.isSuperAdmin,
    canApprove: session.systemRole !== "EMPLOYEE",
    leaveRequests: pendingRequests.map((req) => ({
      id: req.id,
      name: req.employee.name,
      role: req.employee.role,
      department: req.employee.department.name,
      type: req.type,
      reason: req.reason,
      duration: formatDuration(req.startDate, req.endDate),
      days: `${req.days} Day${req.days > 1 ? "s" : ""}`,
      stage: formatStage(req.stage),
      photo: req.employee.photo ?? "",
    })),
    leaveCalendar,
    policies: policies.map((p) => p.content),
  };
}

export async function getAnalyticsData() {
  const session = await requireSession();
  const teamIds = await getTeamEmployeeIds(session);
  const employeeWhere = teamIds ? { id: { in: teamIds } } : {};
  const attendanceWhere = teamIds ? { employeeId: { in: teamIds } } : {};

  const [headcount, attendanceRecords, leaveRequests, departments] = await Promise.all([
    prisma.employee.count({ where: employeeWhere }),
    prisma.attendanceRecord.findMany({ where: attendanceWhere }),
    prisma.leaveRequest.findMany({
      where: teamIds ? { employeeId: { in: teamIds } } : {},
    }),
    prisma.department.findMany({
      where:
        session.systemRole === "ADMIN"
          ? undefined
          : { employees: { some: employeeWhere } },
      include: {
        employees: {
          where: employeeWhere,
          include: { attendance: true },
        },
      },
    }),
  ]);

  const onTime = attendanceRecords.filter((r) => r.status === AttendanceStatus.ON_TIME).length;
  const avgAttendance =
    attendanceRecords.length > 0
      ? ((onTime / attendanceRecords.length) * 100).toFixed(1)
      : "0.0";

  const leaveRate =
    headcount > 0 ? ((leaveRequests.length / headcount) * 100).toFixed(1) : "0.0";

  const totalHours = attendanceRecords.reduce((sum, r) => {
    const [h, m] = r.hours.split(":").map(Number);
    return sum + (h || 0) + (m || 0) / 60;
  }, 0);

  const deptProductivity = departments.slice(0, 4).map((dept) => {
    const empCount = dept.employees.length;
    const presentCount = dept.employees.filter((e) => e.attendance.length > 0).length;
    return {
      label: dept.name.split(" ")[0].slice(0, 4),
      utilization: Math.min(empCount * 8, 40),
      efficiency: empCount > 0 ? Math.round((presentCount / empCount) * 48) : 0,
    };
  });

  const heatmapData = buildHeatmap(attendanceRecords);

  const engDept = departments.find((d) => d.name === "Engineering");
  const engPresent = engDept
    ? engDept.employees.filter((e) =>
        e.attendance.some((a) => a.status === AttendanceStatus.ON_TIME)
      ).length
    : 0;
  const engTotal = engDept?.employees.length ?? 1;
  const engProductivity = Math.round((engPresent / engTotal) * 100 - 80);

  return {
    stats: {
      headcount: headcount.toLocaleString(),
      avgAttendance: `${avgAttendance}%`,
      leaveRate: `${leaveRate}%`,
      overtimeHours: `${Math.round(totalHours)}h`,
    },
    departments: deptProductivity,
    heatmapData,
    insights: {
      productivityChange: engProductivity > 0 ? engProductivity : 12,
      predictedAbsenteeism: Math.min(10, Math.round(Number(leaveRate))),
    },
  };
}

function buildHeatmap(records: { date: Date; status: AttendanceStatus }[]): number[][] {
  const grid: number[][] = Array.from({ length: 7 }, () => Array(12).fill(1));

  for (const record of records) {
    const dayIndex = (record.date.getDay() + 6) % 7;
    const col = Math.min(11, 3 + (record.date.getDate() % 8));
    grid[dayIndex][col] = Math.min(6, grid[dayIndex][col] + 1);
  }

  return grid;
}

export async function getPortalProfileData() {
  const session = await requireSession();
  const today = attendanceDateFor();
  const monthStart = startOfLocalMonth();

  const [employee, pendingLeaveCount, todayRecord] = await Promise.all([
    prisma.employee.findUnique({
      where: { id: session.id },
      include: {
        department: true,
        manager: { select: { name: true, email: true } },
        leaveBalances: true,
        leaveRequests: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        attendance: {
          where: { date: { gte: monthStart, lte: today } },
          orderBy: { date: "desc" },
        },
        notifications: {
          where: { read: false },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    }),
    prisma.leaveRequest.count({
      where: { employeeId: session.id, status: LeaveStatus.PENDING },
    }),
    prisma.attendanceRecord.findFirst({
      where: todayAttendanceWhere(session.id),
    }),
  ]);

  if (!employee) return null;

  const monthAttendance = employee.attendance;
  // Include today's record even if stored under a legacy date key
  if (todayRecord && !monthAttendance.some((a) => a.id === todayRecord.id)) {
    monthAttendance.unshift(todayRecord);
  }

  const presentDays = monthAttendance.filter((a) => a.status !== AttendanceStatus.ABSENT).length;
  const lateDays = monthAttendance.filter((a) => a.status === AttendanceStatus.LATE).length;
  const totalHours = monthAttendance.reduce((sum, r) => {
    const [h, m] = r.hours.split(":").map(Number);
    return sum + (h || 0) + (m || 0) / 60;
  }, 0);

  const settings = await getSystemSettings();

  return {
    user: {
      id: employee.id,
      name: employee.name,
      firstName: employee.name.split(" ")[0],
      email: employee.email,
      role: employee.role,
      photo: employee.photo ?? "",
      phone: employee.phone ?? "",
      address: employee.address ?? "",
      location: employee.location ?? "",
      department: employee.department.name,
      manager: employee.manager?.name ?? "—",
      managerEmail: employee.manager?.email ?? "",
      employmentType: employee.employmentType,
      joinedAt: employee.joinedAt
        ? employee.joinedAt.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })
        : "—",
      performanceScore: employee.performanceScore ?? 92,
      status: formatStatus(employee.status),
    },
    stats: {
      presentDays,
      lateDays,
      attendanceRate:
        monthAttendance.length > 0
          ? Math.round((presentDays / monthAttendance.length) * 100)
          : 0,
      totalHours: `${Math.floor(totalHours)}h ${Math.round((totalHours % 1) * 60)}m`,
      pendingLeave: pendingLeaveCount,
      unreadNotifications: employee.notifications.length,
    },
    today: {
      checkedIn: Boolean(todayRecord?.checkInAt),
      checkIn: todayRecord?.checkIn ?? null,
      checkOut: todayRecord?.checkOut ?? null,
      status: todayRecord ? formatAttendanceStatus(todayRecord.status) : "Absent",
      hours: todayRecord?.hours ?? "00:00",
    },
    leaveBalances: employee.leaveBalances.map((b) => ({
      type: b.type,
      used: b.used,
      total: b.total,
      remaining: b.total - b.used,
      pct: b.total > 0 ? Math.round(((b.total - b.used) / b.total) * 100) : 0,
    })),
    recentLeave: employee.leaveRequests.map((r) => ({
      id: r.id,
      type: r.type,
      status: r.status,
      days: r.days,
      startDate: formatDateOnly(r.startDate),
      endDate: formatDateOnly(r.endDate),
    })),
    recentAttendance: monthAttendance.slice(0, 7).map((a) => ({
      date: formatDateOnly(a.date),
      checkIn: a.checkIn ?? "—",
      checkOut: a.checkOut ?? "—",
      status: formatAttendanceStatus(a.status),
      hours: a.hours,
    })),
    notifications: employee.notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      createdAt: formatAgo(n.createdAt),
    })),
    passwordPolicy: getCreateUserDefaults(settings),
  };
}

export async function getPortalData() {
  const session = await requireSession();
  const today = attendanceDateFor();
  const monthStart = startOfLocalMonth();
  const localToday = new Date();

  const [monthAttendance, balances, todayRecord, employee] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { employeeId: session.id, date: { gte: monthStart, lte: today } },
      orderBy: { date: "desc" },
    }),
    prisma.leaveBalance.findMany({ where: { employeeId: session.id } }),
    prisma.attendanceRecord.findFirst({
      where: todayAttendanceWhere(session.id),
    }),
    prisma.employee.findUnique({ where: { id: session.id } }),
  ]);

  const allMonthRecords = todayRecord && !monthAttendance.some((a) => a.id === todayRecord.id)
    ? [todayRecord, ...monthAttendance]
    : monthAttendance;

  const presentDays = allMonthRecords.filter((a) => a.status !== AttendanceStatus.ABSENT).length;
  const lateEntries = allMonthRecords.filter((a) => a.status === AttendanceStatus.LATE).length;
  const workingDays = allMonthRecords.length || 1;

  return {
    user: {
      id: session.id,
      name: session.name,
      firstName: session.name.split(" ")[0],
      photo: session.photo,
      role: session.jobTitle,
      email: session.email,
      phone: employee?.phone ?? "",
      address: employee?.address ?? "",
      location: employee?.location ?? "",
    },
    monthLabel: localToday.toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase(),
    calendarMonth: localToday.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    calendarYear: localToday.getFullYear(),
    calendarMonthIndex: localToday.getMonth(),
    todayDay: localToday.getDate(),
    attendance: {
      presentDays,
      lateEntries,
      avgRate: Math.round((presentDays / workingDays) * 100),
      history: allMonthRecords.map((a) => ({
        date: formatDateOnly(a.date),
        checkIn: a.checkIn,
        checkOut: a.checkOut,
        status: formatAttendanceStatus(a.status),
        hours: a.hours,
      })),
    },
    leaveBalances: balances.map((b) => ({
      type: b.type,
      used: b.used,
      remaining: b.total - b.used,
      total: b.total,
      pct: b.total > 0 ? Math.round(((b.total - b.used) / b.total) * 100) : 0,
    })),
    performanceScore: employee?.performanceScore ?? 92,
    isCheckedIn: Boolean(todayRecord?.checkInAt && !todayRecord?.checkOutAt),
    checkInTime: todayRecord?.checkIn ?? null,
    todayStatus: todayRecord ? formatAttendanceStatus(todayRecord.status) : ("Absent" as const),
  };
}

export async function getEmployeeLeaveHistory() {
  const session = await requireSession();
  const requests = await prisma.leaveRequest.findMany({
    where: { employeeId: session.id },
    orderBy: { createdAt: "desc" },
  });

  return requests.map((r) => ({
    id: r.id,
    type: r.type,
    reason: r.reason,
    status: r.status,
    days: r.days,
    startDate: formatDateOnly(r.startDate),
    endDate: formatDateOnly(r.endDate),
    createdAt: r.createdAt.toLocaleDateString(),
  }));
}

export type EmployeeRow = Awaited<ReturnType<typeof getEmployees>>[number];
