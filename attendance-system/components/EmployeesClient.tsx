"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  Copy,
  Download,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { SystemRole } from "@prisma/client";
import type { EmployeeRow } from "@/lib/queries";
import type { CreateUserDefaults } from "@/lib/settings";
import { localTodayString } from "@/lib/attendance-filters";
import { cn } from "@/lib/utils";
import { CreateUserDialog } from "@/components/CreateUserDialog";

type EmployeesClientProps = {
  employees: EmployeeRow[];
  userAvatar: string;
  userName: string;
  actorRole: SystemRole;
  departments: { id: string; name: string }[];
  managers: { id: string; name: string; departmentId: string }[];
  createUserDefaults: CreateUserDefaults;
};

type SortKey = "name" | "department" | "role" | "joined" | "attendance";

const PAGE_SIZE = 12;

function employeesToCsv(rows: EmployeeRow[]) {
  const header =
    "ID,Name,Email,Role,Department,Status,Employment Type,Manager,Attendance Today,Check In\n";
  const body = rows
    .map((e) =>
      [
        e.id,
        `"${e.name}"`,
        e.email,
        `"${e.role}"`,
        `"${e.department}"`,
        e.status,
        e.employmentType,
        `"${e.manager}"`,
        e.attendanceToday,
        e.checkInToday ?? "",
      ].join(",")
    )
    .join("\n");
  return header + body;
}

export function EmployeesClient({
  employees,
  userAvatar,
  userName,
  actorRole,
  departments,
  managers,
  createUserDefaults,
}: EmployeesClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const [selected, setSelected] = useState<EmployeeRow | null>(null);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [deptFilter, setDeptFilter] = useState(searchParams.get("dept") ?? "all");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "all");
  const [roleFilter, setRoleFilter] = useState(searchParams.get("role") ?? "all");
  const [attendanceFilter, setAttendanceFilter] = useState(
    searchParams.get("attendance") ?? "all"
  );
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("name");
  const [page, setPage] = useState(1);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.status === "Active").length;
    const onLeave = employees.filter((e) => e.status === "On Leave").length;
    const checkedIn = employees.filter(
      (e) => e.attendanceToday === "On-Time" || e.attendanceToday === "Late"
    ).length;
    const absent = employees.filter((e) => e.attendanceToday === "Absent").length;
    return { total: employees.length, active, onLeave, checkedIn, absent };
  }, [employees]);

  const employmentTypes = useMemo(
    () => [...new Set(employees.map((e) => e.employmentType))].sort(),
    [employees]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = employees.filter((e) => {
      if (deptFilter !== "all" && e.departmentId !== deptFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (roleFilter !== "all" && e.systemRole !== roleFilter) return false;
      if (employmentFilter !== "all" && e.employmentType !== employmentFilter) return false;
      if (attendanceFilter !== "all" && e.attendanceToday !== attendanceFilter) return false;
      if (
        q &&
        !e.name.toLowerCase().includes(q) &&
        !e.email.toLowerCase().includes(q) &&
        !e.role.toLowerCase().includes(q) &&
        !e.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sort) {
        case "department":
          return a.department.localeCompare(b.department) || a.name.localeCompare(b.name);
        case "role":
          return a.role.localeCompare(b.role);
        case "joined":
          return (b.joinedAtRaw ?? "").localeCompare(a.joinedAtRaw ?? "");
        case "attendance":
          return a.attendanceToday.localeCompare(b.attendanceToday);
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return list;
  }, [
    employees,
    search,
    deptFilter,
    statusFilter,
    roleFilter,
    employmentFilter,
    attendanceFilter,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeFilterCount = [
    deptFilter !== "all",
    statusFilter !== "all",
    roleFilter !== "all",
    attendanceFilter !== "all",
    employmentFilter !== "all",
    search.trim(),
  ].filter(Boolean).length;

  function clearFilters() {
    setSearch("");
    setDeptFilter("all");
    setStatusFilter("all");
    setRoleFilter("all");
    setAttendanceFilter("all");
    setEmploymentFilter("all");
    setPage(1);
    startTransition(() => router.push("/employees"));
  }

  function exportRows(rows: EmployeeRow[]) {
    const csv = employeesToCsv(rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `employees-${localTodayString()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === paged.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paged.map((e) => e.id)));
    }
  }

  async function copyEmail(email: string) {
    await navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <Header
        title="Employee Directory"
        description="Manage your organization's workforce and roles"
        searchPlaceholder="Search employees, roles, or skills..."
        userAvatar={userAvatar}
        userName={userName}
      />
      <main className="flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total", value: stats.total, className: "text-foreground" },
              { label: "Active", value: stats.active, className: "text-chart-1" },
              { label: "On Leave", value: stats.onLeave, className: "text-chart-4" },
              { label: "Checked In", value: stats.checkedIn, className: "text-primary" },
              { label: "Absent Today", value: stats.absent, className: "text-destructive" },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent className="pt-4">
                  <p className={cn("text-2xl font-bold", s.className)}>{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardContent className="flex flex-wrap items-end gap-3 pt-6">
              <div className="min-w-[200px] flex-1 space-y-2">
                <Label htmlFor="emp-search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    id="emp-search"
                    placeholder="Name, email, role, department..."
                    value={search}
                    className="pl-9"
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Department</Label>
                <Select
                  value={deptFilter}
                  onValueChange={(v) => {
                    setDeptFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="On Leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Today</Label>
                <Select
                  value={attendanceFilter}
                  onValueChange={(v) => {
                    setAttendanceFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="On-Time">On-Time</SelectItem>
                    <SelectItem value="Late">Late</SelectItem>
                    <SelectItem value="Absent">Absent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="ghost" size="sm" className="gap-2" onClick={() => setAdvancedOpen((o) => !o)}>
                <SlidersHorizontal className="size-4" />
                More
              </Button>
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" className="gap-1" onClick={clearFilters}>
                  <X className="size-4" />
                  Clear
                </Button>
              )}
            </CardContent>
            {advancedOpen && (
              <CardContent className="flex flex-wrap items-end gap-3 border-t pt-4">
                <div className="space-y-2">
                  <Label>System Role</Label>
                  <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); setPage(1); }}>
                    <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="MANAGER">Manager</SelectItem>
                      <SelectItem value="EMPLOYEE">Employee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Employment</Label>
                  <Select value={employmentFilter} onValueChange={(v) => { setEmploymentFilter(v); setPage(1); }}>
                    <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      {employmentTypes.map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Sort by</Label>
                  <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                    <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Name</SelectItem>
                      <SelectItem value="department">Department</SelectItem>
                      <SelectItem value="role">Job title</SelectItem>
                      <SelectItem value="joined">Join date</SelectItem>
                      <SelectItem value="attendance">Attendance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            )}
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(actorRole === "ADMIN" || actorRole === "MANAGER") && (
                <CreateUserDialog
                  actorRole={actorRole}
                  departments={departments}
                  managers={managers}
                  defaults={createUserDefaults}
                />
              )}
              <Button variant="outline" size="sm" className="gap-2" onClick={() => exportRows(filtered)}>
                <Download className="size-4" />
                Export {filtered.length}
              </Button>
              {selectedIds.size > 0 && (
                <Button variant="secondary" size="sm" className="gap-2" onClick={() => exportRows(filtered.filter((e) => selectedIds.has(e.id)))}>
                  Export selected ({selectedIds.size})
                </Button>
              )}
              <Button variant="ghost" size="sm" className="gap-2" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
                <RefreshCw className={cn("size-4", pending && "animate-spin")} />
                Refresh
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {filtered.length} of {employees.length}
              </span>
              <div className="flex items-center rounded-lg border p-1">
                <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon-sm" onClick={() => setView("grid")}>
                  <LayoutGrid className="size-4" />
                </Button>
                <Button variant={view === "list" ? "secondary" : "ghost"} size="icon-sm" onClick={() => setView("list")}>
                  <List className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          {view === "list" && paged.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <button type="button" onClick={toggleSelectAll} className="flex items-center gap-1 hover:text-foreground">
                {selectedIds.size === paged.length ? <CheckSquare className="size-4" /> : <Square className="size-4" />}
                Select page
              </button>
            </div>
          )}

          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground">
                No employees match your filters.
              </CardContent>
            </Card>
          ) : (
            <div className={cn(view === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "space-y-3")}>
              {paged.map((emp) =>
                view === "grid" ? (
                  <Card key={emp.id} className="group relative cursor-pointer transition-shadow hover:shadow-md" onClick={() => setSelected(emp)}>
                    <button
                      type="button"
                      className="absolute left-3 top-3 z-10 opacity-0 transition-opacity group-hover:opacity-100"
                      onClick={(e) => { e.stopPropagation(); toggleSelect(emp.id); }}
                    >
                      {selectedIds.has(emp.id) ? <CheckSquare className="size-4 text-primary" /> : <Square className="size-4 text-muted-foreground" />}
                    </button>
                    <CardContent className="flex flex-col items-center pt-6 text-center">
                      <div className="relative mb-4">
                        <Avatar className="size-24 border-4 border-background">
                          <AvatarImage src={emp.photo} alt={emp.name} />
                          <AvatarFallback>{emp.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className={cn("absolute bottom-1 right-1 size-4 rounded-full border-2 border-background", emp.status === "Active" ? "bg-chart-3" : "bg-chart-4")} />
                      </div>
                      <h3 className="font-semibold">{emp.name}</h3>
                      <p className="text-sm font-medium text-primary">{emp.role}</p>
                      <div className="mt-2 flex flex-wrap justify-center gap-1">
                        <Badge variant="secondary">{emp.department}</Badge>
                        <AttendancePill status={emp.attendanceToday} />
                      </div>
                    </CardContent>
                    <CardFooter className="justify-between border-t pt-4 text-xs text-muted-foreground">
                      <span>ID #{emp.id}</span>
                      <ArrowRight className="size-4" />
                    </CardFooter>
                  </Card>
                ) : (
                  <Card key={emp.id} className="cursor-pointer transition-shadow hover:shadow-md" onClick={() => setSelected(emp)}>
                    <CardContent className="flex items-center gap-4 py-4">
                      <button type="button" onClick={(e) => { e.stopPropagation(); toggleSelect(emp.id); }}>
                        {selectedIds.has(emp.id) ? <CheckSquare className="size-4 text-primary" /> : <Square className="size-4 text-muted-foreground" />}
                      </button>
                      <div className="relative">
                        <Avatar className="size-12">
                          <AvatarImage src={emp.photo} alt={emp.name} />
                          <AvatarFallback>{emp.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className={cn("absolute bottom-0 right-0 size-3 rounded-full border-2 border-background", emp.status === "Active" ? "bg-chart-3" : "bg-chart-4")} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{emp.name}</p>
                        <p className="text-sm text-muted-foreground">{emp.role}</p>
                      </div>
                      <Badge variant="outline">{emp.department}</Badge>
                      <AttendancePill status={emp.attendanceToday} />
                      <Badge variant={emp.status === "Active" ? "secondary" : "outline"}>{emp.status}</Badge>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </CardContent>
                  </Card>
                )
              )}
            </div>
          )}

          {filtered.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Page {safePage} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>Prev</Button>
                <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>Next</Button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader><SheetTitle>Employee Profile</SheetTitle></SheetHeader>
              <div className="flex flex-col items-center px-4 py-6">
                <Avatar className="size-28 border-4 border-muted">
                  <AvatarImage src={selected.photo} alt={selected.name} />
                  <AvatarFallback>{selected.name[0]}</AvatarFallback>
                </Avatar>
                <h3 className="mt-4 text-xl font-bold">{selected.name}</h3>
                <p className="text-sm font-medium text-primary">{selected.role}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <Badge variant={selected.status === "Active" ? "secondary" : "outline"}>{selected.status}</Badge>
                  <Badge variant="outline">{selected.systemRole}</Badge>
                  <AttendancePill status={selected.attendanceToday} />
                </div>
              </div>

              <div className="space-y-4 px-4">
                <Card>
                  <CardHeader className="pb-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Contact</p>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex items-center gap-3"><Mail className="size-4 text-muted-foreground" />{selected.email}</div>
                    <div className="flex items-center gap-3"><Phone className="size-4 text-muted-foreground" />{selected.phone || "—"}</div>
                    <div className="flex items-center gap-3"><MapPin className="size-4 text-muted-foreground" />{selected.location || "—"}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Work</p>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4 text-sm">
                    <div><p className="text-muted-foreground">Department</p><p className="font-medium">{selected.department}</p></div>
                    <div><p className="text-muted-foreground">Reports To</p><p className="font-medium">{selected.manager}</p></div>
                    <div><p className="text-muted-foreground">Joined</p><p className="font-medium">{selected.joinedAt}</p></div>
                    <div><p className="text-muted-foreground">Employment</p><p className="font-medium">{selected.employmentType}</p></div>
                    <div><p className="text-muted-foreground">Check-in</p><p className="font-medium">{selected.checkInToday ?? "—"}</p></div>
                    <div><p className="text-muted-foreground">Hours today</p><p className="font-medium">{selected.hoursToday ?? "—"}</p></div>
                  </CardContent>
                </Card>
              </div>

              <SheetFooter className="mt-6 flex-col gap-2 px-4 sm:flex-col">
                <div className="flex w-full gap-2">
                  <Button className="flex-1" asChild>
                    <a href={`mailto:${selected.email}`}>Send Email</a>
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => copyEmail(selected.email)} title="Copy email">
                    <Copy className="size-4" />
                  </Button>
                </div>
                {copied && <p className="text-xs text-chart-1">Email copied!</p>}
                <Button variant="outline" className="w-full gap-2" asChild>
                  <Link href={`/attendance?from=${localTodayString()}&q=${encodeURIComponent(selected.name.split(" ")[0])}`}>
                    <Calendar className="size-4" />
                    View attendance history
                  </Link>
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function AttendancePill({ status }: { status: string }) {
  const variant =
    status === "On-Time" ? "secondary" : status === "Late" ? "outline" : "destructive";
  return (
    <Badge variant={variant} className="text-[10px]">
      {status === "Absent" ? "Absent today" : status}
    </Badge>
  );
}
