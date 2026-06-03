import { parseDateInput, formatDateOnly, formatDateRange, localTodayString } from "@/lib/dates";

export { localTodayString };

export type AttendanceStatusFilter =
  | "all"
  | "present"
  | "absent"
  | "late"
  | "on-time"
  | "remote";

export type AttendanceSort = "name" | "check-in" | "hours" | "status" | "date";

export type AttendanceFilters = {
  dateFrom?: string;
  dateTo?: string;
  departmentId?: string;
  status?: AttendanceStatusFilter;
  search?: string;
  remoteOnly?: boolean;
  sort?: AttendanceSort;
  page?: number;
  pageSize?: number;
};

export type AttendanceRecordRow = {
  id: string;
  employeeId: string;
  name: string;
  dept: string;
  deptId: string;
  checkIn: string;
  checkOut: string;
  status: "On-Time" | "Late" | "Absent";
  hours: string;
  photo: string;
  date?: string;
  isRemote: boolean;
  location?: string;
};

export function parseAttendanceFilters(
  params: Record<string, string | string[] | undefined>
): AttendanceFilters {
  const get = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v : undefined;
  };

  const today = localTodayString();

  return {
    dateFrom: get("from") ?? today,
    dateTo: get("to") ?? get("from") ?? today,
    departmentId: get("dept") ?? "all",
    status: (get("status") as AttendanceStatusFilter) ?? "all",
    search: get("q") ?? "",
    remoteOnly: get("remote") === "1",
    sort: (get("sort") as AttendanceSort) ?? "name",
    page: Math.max(1, Number(get("page") ?? 1)),
    pageSize: Math.min(50, Math.max(10, Number(get("size") ?? 20))),
  };
}

export function buildAttendanceSearchParams(filters: AttendanceFilters) {
  const p = new URLSearchParams();
  const from = filters.dateFrom ?? localTodayString();
  const to = filters.dateTo ?? from;

  p.set("from", from);
  if (to !== from) p.set("to", to);

  if (filters.departmentId && filters.departmentId !== "all") p.set("dept", filters.departmentId);
  if (filters.status && filters.status !== "all") p.set("status", filters.status);
  if (filters.search?.trim()) p.set("q", filters.search.trim());
  if (filters.remoteOnly) p.set("remote", "1");
  if (filters.sort && filters.sort !== "name") p.set("sort", filters.sort);
  if (filters.page && filters.page > 1) p.set("page", String(filters.page));
  if (filters.pageSize && filters.pageSize !== 20) p.set("size", String(filters.pageSize));

  return p;
}

export function formatAttendanceDateLabel(from: string, to: string) {
  const start = parseDateInput(from);
  const end = parseDateInput(to);
  if (from === to) {
    return start.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  }
  return formatDateRange(start, end);
}

export function attendanceRowsToCsv(rows: AttendanceRecordRow[]) {
  const header = "Date,Employee,Department,Check In,Check Out,Status,Hours,Remote,Location\n";
  const body = rows
    .map((r) =>
      [
        r.date ?? "",
        `"${r.name}"`,
        `"${r.dept}"`,
        r.checkIn,
        r.checkOut,
        r.status,
        r.hours,
        r.isRemote ? "Yes" : "No",
        r.location ? `"${r.location}"` : "",
      ].join(",")
    )
    .join("\n");
  return header + body;
}
