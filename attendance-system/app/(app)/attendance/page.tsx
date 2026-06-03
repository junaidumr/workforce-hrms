import { AttendanceClient } from "@/components/AttendanceClient";
import { parseAttendanceFilters } from "@/lib/attendance-filters";
import { getAttendancePageData, getCurrentUser } from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { SystemRole } from "@prisma/client";

export const dynamic = "force-dynamic";

type AttendancePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AttendancePage({ searchParams }: AttendancePageProps) {
  await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const params = await searchParams;
  const filters = parseAttendanceFilters(params);

  const [data, currentUser] = await Promise.all([
    getAttendancePageData(filters),
    getCurrentUser(),
  ]);

  return (
    <AttendanceClient
      data={data}
      userAvatar={currentUser?.photo}
      userName={currentUser?.name}
    />
  );
}
