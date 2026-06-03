"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type AttendanceFilters,
  type AttendanceRecordRow,
  type AttendanceSort,
  type AttendanceStatusFilter,
  attendanceRowsToCsv,
  buildAttendanceSearchParams,
  localTodayString,
} from "@/lib/attendance-filters";
import type { getAttendancePageData } from "@/lib/queries";
import { cn } from "@/lib/utils";

type AttendanceData = Awaited<ReturnType<typeof getAttendancePageData>>;

type AttendanceClientProps = {
  data: AttendanceData;
  userAvatar?: string;
  userName?: string;
};

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "On-Time" ? "secondary" : status === "Late" ? "outline" : "destructive";
  return <Badge variant={variant}>{status}</Badge>;
}

export function AttendanceClient({ data, userAvatar, userName }: AttendanceClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(data.filters.search);

  const { filters } = data;

  const applyFilters = useCallback(
    (patch: Partial<AttendanceFilters>, resetPage = true) => {
      const next: AttendanceFilters = {
        ...filters,
        ...patch,
        page: resetPage ? 1 : patch.page ?? filters.page,
      };
      const qs = buildAttendanceSearchParams(next);
      const url = qs.toString() ? `/attendance?${qs}` : "/attendance";
      startTransition(() => router.push(url));
    },
    [filters, router]
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.departmentId !== "all") n += 1;
    if (filters.status !== "all") n += 1;
    if (filters.search) n += 1;
    if (filters.remoteOnly) n += 1;
    if (filters.sort !== "name") n += 1;
    if (filters.dateFrom !== localTodayString() || filters.dateTo !== localTodayString()) n += 1;
    return n;
  }, [filters]);

  function handleExport() {
    const csv = attendanceRowsToCsv(data.exportRows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${filters.dateFrom}${filters.dateTo !== filters.dateFrom ? `_to_${filters.dateTo}` : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setSearchInput("");
    startTransition(() => router.push("/attendance"));
  }

  return (
    <>
      <Header
        title="Attendance"
        description={data.dateLabel}
        searchPlaceholder="Search employees..."
        userAvatar={userAvatar}
        userName={userName}
      />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {data.isSingleDay ? (
                <>
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-chart-1 opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-chart-1" />
                  </span>
                  Live roster · {data.totalRows} employees
                </>
              ) : (
                <>Showing {data.totalRows} records across date range</>
              )}
              {data.attendanceRate !== null && (
                <Badge variant="outline" className="ml-1">
                  {data.attendanceRate}% attendance rate
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={pending}
                onClick={() => router.refresh()}
              >
                <RefreshCw className={cn("size-4", pending && "animate-spin")} />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={data.exportRows.length === 0}
                onClick={handleExport}
              >
                <Download className="size-4" />
                Export CSV
              </Button>
            </div>
          </div>

          {data.error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {data.error}
            </p>
          )}

          <Card>
            <CardContent className="flex flex-wrap items-end gap-4 pt-6">
              <div className="space-y-2">
                <Label htmlFor="date-from">From</Label>
                <Input
                  id="date-from"
                  type="date"
                  value={filters.dateFrom}
                  className="w-[160px]"
                  onChange={(e) => applyFilters({ dateFrom: e.target.value, dateTo: filters.dateTo < e.target.value ? e.target.value : filters.dateTo })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date-to">To</Label>
                <Input
                  id="date-to"
                  type="date"
                  value={filters.dateTo}
                  min={filters.dateFrom}
                  className="w-[160px]"
                  onChange={(e) => applyFilters({ dateTo: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Department</Label>
                <Select
                  value={filters.departmentId}
                  onValueChange={(v) => applyFilters({ departmentId: v })}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {data.departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={filters.status}
                  onValueChange={(v) => applyFilters({ status: v as AttendanceStatusFilter })}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="present">Present</SelectItem>
                    <SelectItem value="on-time">On-Time</SelectItem>
                    <SelectItem value="late">Late</SelectItem>
                    <SelectItem value="absent">Absent</SelectItem>
                    <SelectItem value="remote">Remote</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 min-w-[200px] flex-1">
                <Label htmlFor="search">Employee</Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by name..."
                    value={searchInput}
                    className="pl-9"
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") applyFilters({ search: searchInput });
                    }}
                  />
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2"
                onClick={() => setAdvancedOpen((o) => !o)}
              >
                <SlidersHorizontal className="size-4" />
                Advanced
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="size-5 rounded-full p-0 text-[10px]">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground" onClick={clearFilters}>
                  <X className="size-4" />
                  Clear
                </Button>
              )}
            </CardContent>
            {advancedOpen && (
              <CardContent className="border-t pt-4">
                <div className="flex flex-wrap items-end gap-4">
                  <div className="space-y-2">
                    <Label>Sort by</Label>
                    <Select
                      value={filters.sort}
                      onValueChange={(v) => applyFilters({ sort: v as AttendanceSort }, false)}
                    >
                      <SelectTrigger className="w-[160px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">Name</SelectItem>
                        <SelectItem value="check-in">Check-in time</SelectItem>
                        <SelectItem value="hours">Hours worked</SelectItem>
                        <SelectItem value="status">Status</SelectItem>
                        {!data.isSingleDay && <SelectItem value="date">Date</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Page size</Label>
                    <Select
                      value={String(filters.pageSize)}
                      onValueChange={(v) => applyFilters({ pageSize: Number(v) })}
                    >
                      <SelectTrigger className="w-[120px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10 rows</SelectItem>
                        <SelectItem value="20">20 rows</SelectItem>
                        <SelectItem value="50">50 rows</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm">
                    <input
                      type="checkbox"
                      checked={filters.remoteOnly}
                      onChange={(e) => applyFilters({ remoteOnly: e.target.checked })}
                      className="size-4 rounded border-input"
                    />
                    Remote check-ins only
                  </label>
                  <Button size="sm" onClick={() => applyFilters({ search: searchInput })}>
                    Apply search
                  </Button>
                </div>
              </CardContent>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>Active Attendance</CardTitle>
                  <CardDescription>
                    {data.isSingleDay
                      ? "Live check-in status for selected day"
                      : "Historical attendance across selected range"}
                  </CardDescription>
                </div>
                <Badge variant="secondary">{data.activeNow} Active Now</Badge>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Employee</TableHead>
                      {!data.isSingleDay && <TableHead>Date</TableHead>}
                      <TableHead>Dept</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead>Check-out</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-6 text-right">Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.records.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={data.isSingleDay ? 6 : 7}
                          className="py-10 text-center text-muted-foreground"
                        >
                          No attendance records match your filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.records.map((row) => (
                        <AttendanceRow key={`${row.id}-${row.date}`} row={row} showDate={!data.isSingleDay} />
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              <CardFooter className="flex items-center justify-between border-t px-6 py-4">
                <p className="text-sm text-muted-foreground">
                  Page {filters.page} of {data.totalPages} · {data.totalRows} total
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filters.page <= 1 || pending}
                    onClick={() => applyFilters({ page: filters.page - 1 }, false)}
                  >
                    <ChevronLeft className="size-4" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filters.page >= data.totalPages || pending}
                    onClick={() => applyFilters({ page: filters.page + 1 }, false)}
                  >
                    Next
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </CardFooter>
            </Card>

            <div className="space-y-6 lg:col-span-4">
              <Card>
                <CardHeader>
                  <CardTitle>Activity Stream</CardTitle>
                  <CardDescription>Recent check-in events</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64 pr-4">
                    <div className="relative space-y-6 pl-6">
                      <div className="absolute bottom-0 left-[7px] top-0 w-px bg-border" />
                      {data.activityStream.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No activity in this period.</p>
                      ) : (
                        data.activityStream.map((item, i) => (
                          <div key={`${item.name}-${item.time}-${i}`} className="relative">
                            <span
                              className={cn(
                                "absolute -left-6 top-1 size-3 rounded-full border-2 border-background",
                                item.variant === "destructive" ? "bg-destructive" : "bg-chart-1"
                              )}
                            />
                            <p
                              className={cn(
                                "text-sm font-medium",
                                item.variant === "destructive" && "text-destructive"
                              )}
                            >
                              {item.name}{" "}
                              {item.variant !== "destructive" && (
                                <span className="font-normal text-muted-foreground">{item.action}</span>
                              )}
                            </p>
                            {item.variant === "destructive" && (
                              <p className="text-sm text-muted-foreground">{item.action}</p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {item.time}
                              {item.location && ` · ${item.location}`}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    {data.isSingleDay ? "Today's Summary" : "Range Summary"}
                  </CardTitle>
                  <CardDescription>Click a stat to filter</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3">
                  {data.summary.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() =>
                        applyFilters({
                          status: filters.status === s.filter ? "all" : s.filter,
                        })
                      }
                      className={cn(
                        "rounded-lg bg-muted/50 p-4 text-left transition-colors hover:bg-muted",
                        filters.status === s.filter && "ring-2 ring-primary"
                      )}
                    >
                      <p className={cn("text-2xl font-bold", s.className)}>{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {data.attendanceRate !== null && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Attendance Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-muted-foreground">Checked in</span>
                      <span className="font-medium">{data.attendanceRate}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-chart-1 transition-all"
                        style={{ width: `${data.attendanceRate}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

function AttendanceRow({ row, showDate }: { row: AttendanceRecordRow; showDate: boolean }) {
  return (
    <TableRow className={cn(row.status === "Absent" && "bg-destructive/5")}>
      <TableCell className="pl-6">
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarImage src={row.photo} alt={row.name} />
            <AvatarFallback>{row.name[0]}</AvatarFallback>
          </Avatar>
          <div>
            <span className="font-medium">{row.name}</span>
            {row.isRemote && (
              <Badge variant="outline" className="ml-2 text-[10px]">
                Remote
              </Badge>
            )}
          </div>
        </div>
      </TableCell>
      {showDate && (
        <TableCell className="text-muted-foreground text-xs">{row.date}</TableCell>
      )}
      <TableCell className="text-muted-foreground">{row.dept}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">{row.checkIn}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">{row.checkOut}</TableCell>
      <TableCell>
        <StatusBadge status={row.status} />
      </TableCell>
      <TableCell className="pr-6 text-right font-mono text-xs text-muted-foreground">
        {row.hours}
      </TableCell>
    </TableRow>
  );
}
