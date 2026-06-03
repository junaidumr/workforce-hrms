import type { SystemRole } from "@prisma/client";
import type { SessionUser } from "@/lib/auth";

export const MANAGER_BLOCKED_ROUTES = ["/settings"] as const;

export function getNavForRole(role: SystemRole) {
  const adminNav = [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" as const },
    { href: "/employees", label: "Employees", icon: "group" as const },
    { href: "/attendance", label: "Attendance", icon: "event_available" as const },
    { href: "/leave", label: "Leave", icon: "event_busy" as const },
    { href: "/analytics", label: "Analytics", icon: "insights" as const },
    { href: "/settings", label: "Settings", icon: "settings" as const },
  ];

  const managerNav = [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" as const },
    { href: "/employees", label: "My Team", icon: "group" as const },
    { href: "/attendance", label: "Attendance", icon: "event_available" as const },
    { href: "/leave", label: "Leave", icon: "event_busy" as const },
    { href: "/analytics", label: "Team Analytics", icon: "insights" as const },
  ];

  const employeeNav = [
    { href: "/portal", label: "My Portal", icon: "dashboard" as const },
    { href: "/portal/attendance", label: "My Attendance", icon: "event_available" as const },
    { href: "/portal/leave", label: "My Leave", icon: "event_busy" as const },
    { href: "/portal/profile", label: "Profile", icon: "group" as const },
  ];

  if (role === "ADMIN") return adminNav;
  if (role === "MANAGER") return managerNav;
  return employeeNav;
}

export function canCreateRole(actor: SessionUser, targetRole: SystemRole): boolean {
  if (actor.systemRole === "ADMIN") {
    return targetRole === "MANAGER" || targetRole === "EMPLOYEE";
  }
  if (actor.systemRole === "MANAGER") {
    return targetRole === "EMPLOYEE";
  }
  return false;
}

export function canManageEmployee(actor: SessionUser, employee: { id: string; managerId: string | null; systemRole: SystemRole }) {
  if (actor.systemRole === "ADMIN") return true;
  if (actor.systemRole === "MANAGER") {
    return employee.managerId === actor.id && employee.systemRole === "EMPLOYEE";
  }
  return actor.id === employee.id;
}

export async function getTeamEmployeeIds(session: SessionUser): Promise<string[] | null> {
  if (session.isSuperAdmin || session.systemRole === "ADMIN") return null;
  if (session.systemRole === "MANAGER") {
    const { prisma } = await import("@/lib/db");
    const team = await prisma.employee.findMany({
      where: { managerId: session.id },
      select: { id: true },
    });
    return team.map((e) => e.id);
  }
  return [session.id];
}

/** Prisma filter: which leave requests a user can see */
export function getLeaveRequestWhere(session: SessionUser) {
  if (session.isSuperAdmin || session.systemRole === "ADMIN") {
    return {};
  }

  if (session.systemRole === "MANAGER") {
    return {
      employee: {
        OR: [
          { managerId: session.id },
          ...(session.departmentId
            ? [{ departmentId: session.departmentId, managerId: null }]
            : []),
        ],
      },
    };
  }

  return { employeeId: session.id };
}

export function canReviewLeaveRequest(
  session: SessionUser,
  employee: { managerId: string | null; departmentId: string }
): boolean {
  if (session.isSuperAdmin || session.systemRole === "ADMIN") return true;
  if (session.systemRole === "MANAGER") {
    return (
      employee.managerId === session.id ||
      (employee.managerId === null && employee.departmentId === session.departmentId)
    );
  }
  return false;
}
