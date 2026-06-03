import { DashboardClient } from "@/components/DashboardClient";
import {
  getAuditLogWithPhotos,
  getCreateUserFormDefaults,
  getCurrentUser,
  getDashboardAttendanceTrend,
  getDashboardStats,
  getDepartmentPresence,
  getDepartments,
  getManagers,
  getRecentLateArrivals,
} from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { SystemRole } from "@prisma/client";

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parsePeriod(params: Record<string, string | string[] | undefined>) {
  const raw = params.period;
  const value = typeof raw === "string" ? Number(raw) : 30;
  if ([7, 30, 90, 180].includes(value)) return value;
  return 30;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const params = await searchParams;
  const period = parsePeriod(params);

  const [
    stats,
    departments,
    auditLog,
    currentUser,
    deptList,
    managers,
    createUserDefaults,
    trend,
    lateArrivals,
  ] = await Promise.all([
    getDashboardStats(),
    getDepartmentPresence(),
    getAuditLogWithPhotos(),
    getCurrentUser(),
    getDepartments(),
    getManagers(),
    getCreateUserFormDefaults(),
    getDashboardAttendanceTrend(period),
    getRecentLateArrivals(),
  ]);

  return (
    <DashboardClient
      stats={stats}
      trend={trend}
      departments={departments}
      auditLog={auditLog}
      lateArrivals={lateArrivals}
      period={period}
      userAvatar={currentUser?.photo}
      userName={currentUser?.name}
      actorRole={currentUser!.systemRole}
      deptList={deptList}
      managers={managers}
      createUserDefaults={createUserDefaults}
    />
  );
}
