"use client";

import { useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SystemRole } from "@prisma/client";
import {
  BadgeCheck,
  Clock,
  RefreshCw,
  UserMinus,
  Users,
} from "lucide-react";
import { Header } from "@/components/Header";
import { StatCard } from "@/components/StatCard";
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
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { DashboardManagementActions } from "@/components/DashboardManagementActions";
import type { CreateUserDefaults } from "@/lib/settings";
import type {
  getAuditLogWithPhotos,
  getDashboardAttendanceTrend,
  getDashboardStats,
  getDepartmentPresence,
  getRecentLateArrivals,
} from "@/lib/queries";
import { localTodayString } from "@/lib/attendance-filters";
import { cn } from "@/lib/utils";

type DashboardData = {
  stats: Awaited<ReturnType<typeof getDashboardStats>>;
  trend: Awaited<ReturnType<typeof getDashboardAttendanceTrend>>;
  departments: Awaited<ReturnType<typeof getDepartmentPresence>>;
  auditLog: Awaited<ReturnType<typeof getAuditLogWithPhotos>>;
  lateArrivals: Awaited<ReturnType<typeof getRecentLateArrivals>>;
  period: number;
};

type DashboardClientProps = DashboardData & {
  userAvatar?: string;
  userName?: string;
  actorRole: SystemRole;
  deptList: { id: string; name: string }[];
  managers: { id: string; name: string; departmentId: string }[];
  createUserDefaults: CreateUserDefaults;
};

function buildTrendPath(points: { pct: number }[], width: number, height: number) {
  if (points.length === 0) {
    return { line: "", area: "", coords: [] as { x: number; y: number }[] };
  }
  const pad = 8;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const max = 100;

  const coords = points.map((p, i) => {
    const x = pad + (i / Math.max(points.length - 1, 1)) * innerW;
    const y = pad + innerH - (p.pct / max) * innerH;
    return { x, y };
  });

  const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  const area = `${line} L${coords[coords.length - 1].x},${height - pad} L${coords[0].x},${height - pad} Z`;
  return { line, area, coords };
}

export function DashboardClient({
  stats,
  trend,
  departments,
  auditLog,
  lateArrivals,
  period,
  userAvatar,
  userName,
  actorRole,
  deptList,
  managers,
  createUserDefaults,
}: DashboardClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const today = localTodayString();

  const chart = useMemo(() => buildTrendPath(trend.points, 800, 200), [trend.points]);

  const xLabels = useMemo(() => {
    if (trend.points.length <= 5) return trend.points.map((p) => p.label);
    const step = Math.floor(trend.points.length / 4);
    return [0, step, step * 2, step * 3, trend.points.length - 1].map(
      (i) => trend.points[i]?.label ?? ""
    );
  }, [trend.points]);

  const avgAttendance = useMemo(() => {
    if (trend.points.length === 0) return 0;
    return Math.round(
      trend.points.reduce((sum, p) => sum + p.pct, 0) / trend.points.length
    );
  }, [trend.points]);

  function setPeriod(days: string) {
    startTransition(() => router.push(`/dashboard?period=${days}`));
  }

  return (
    <>
      <Header
        title="Dashboard"
        description="Workforce overview for today"
        searchPlaceholder="Search employees, departments..."
        userAvatar={userAvatar}
        userName={userName}
      />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {stats.totalWorkforceNum} people · {stats.activePct} checked in today
              {stats.pendingLeaves > 0 && (
                <Badge variant="outline" className="ml-2">
                  {stats.pendingLeaves} pending leave{stats.pendingLeaves !== 1 ? "s" : ""}
                </Badge>
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              disabled={pending}
              onClick={() => startTransition(() => router.refresh())}
            >
              <RefreshCw className={cn("size-4", pending && "animate-spin")} />
              Refresh
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link href="/employees" className="block transition-opacity hover:opacity-90">
              <StatCard
                label="Total Workforce"
                value={stats.totalWorkforce}
                trend={stats.workforceTrend}
                trendUp={stats.workforceTrendUp}
                icon={Users}
              />
            </Link>
            <Link
              href={`/attendance?from=${today}&to=${today}&status=present`}
              className="block transition-opacity hover:opacity-90"
            >
              <StatCard
                label="Active Today"
                value={stats.activeToday}
                trend={stats.activeTrend}
                trendUp={stats.activeTrendUp}
                icon={BadgeCheck}
                variant="success"
              />
            </Link>
            <Link
              href="/employees"
              className="block transition-opacity hover:opacity-90"
            >
              <StatCard
                label="Off-Duty"
                value={stats.offDuty}
                trend={stats.offDutyTrend}
                trendUp={stats.offDutyTrendUp}
                icon={UserMinus}
                variant="destructive"
              />
            </Link>
            <Link
              href={`/attendance?from=${today}&to=${today}&status=late`}
              className="block transition-opacity hover:opacity-90"
            >
              <StatCard
                label="Tardy Alerts"
                value={stats.tardy}
                trend={stats.tardyTrend}
                icon={Clock}
                variant="warning"
              />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Attendance Trend</CardTitle>
                  <CardDescription>
                    Daily check-in rate · avg {avgAttendance}% over {period} days
                  </CardDescription>
                </div>
                <Select value={String(period)} onValueChange={setPeriod} disabled={pending}>
                  <SelectTrigger className="h-8 w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Last 7 Days</SelectItem>
                    <SelectItem value="30">Last 30 Days</SelectItem>
                    <SelectItem value="90">Last 90 Days</SelectItem>
                    <SelectItem value="180">Last 6 Months</SelectItem>
                  </SelectContent>
                </Select>
              </CardHeader>
              <CardContent>
                {trend.points.length === 0 ? (
                  <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
                    No attendance data for this period
                  </div>
                ) : (
                  <div className="relative h-56 w-full">
                    <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 800 200">
                      <defs>
                        <linearGradient id="dash-chart-gradient" x1="0%" x2="0%" y1="0%" y2="100%">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.15" />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {chart.area && (
                        <path d={chart.area} fill="url(#dash-chart-gradient)" />
                      )}
                      {chart.line && (
                        <path
                          d={chart.line}
                          fill="none"
                          stroke="var(--chart-1)"
                          strokeWidth="2.5"
                        />
                      )}
                      {chart.coords?.map((c, i) =>
                        i === chart.coords!.length - 1 ? (
                          <circle key={i} cx={c.x} cy={c.y} r="5" fill="var(--chart-1)" />
                        ) : null
                      )}
                    </svg>
                    <Badge className="absolute left-1/2 top-2 -translate-x-1/2">
                      {stats.activePct} Attendance · Today
                    </Badge>
                  </div>
                )}
              </CardContent>
              <CardFooter className="justify-between text-xs uppercase tracking-wider text-muted-foreground">
                {xLabels.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </CardFooter>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Management Actions</CardTitle>
                <CardDescription>Quick shortcuts for HR admins</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <DashboardManagementActions
                  actorRole={actorRole}
                  departments={deptList}
                  managers={managers}
                  createUserDefaults={createUserDefaults}
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Late Arrivals Today</CardTitle>
                <CardDescription>Employees who checked in late</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {lateArrivals.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No late arrivals today.</p>
                ) : (
                  lateArrivals.map((person) => (
                    <div key={person.name + person.checkIn} className="flex items-center gap-3">
                      <Avatar className="size-8">
                        <AvatarImage src={person.photo} alt={person.name} />
                        <AvatarFallback>{person.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{person.name}</p>
                        <p className="text-xs text-muted-foreground">{person.department}</p>
                      </div>
                      <Badge variant="outline">{person.checkIn}</Badge>
                    </div>
                  ))
                )}
                {lateArrivals.length > 0 && (
                  <Button variant="link" className="h-auto p-0 text-xs" asChild>
                    <Link href={`/attendance?from=${today}&status=late`}>View all late →</Link>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Pending Leave</CardTitle>
                  <CardDescription>Awaiting approval</CardDescription>
                </div>
                {stats.pendingLeaves > 0 && (
                  <Badge variant="secondary">{stats.pendingLeaves}</Badge>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{stats.pendingLeaves}</p>
                <p className="mt-1 text-sm text-muted-foreground">requests need review</p>
                <Button className="mt-4 w-full" variant="outline" asChild>
                  <Link href="/leave">Review leave requests</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Departmental Presence</CardTitle>
                <CardDescription>Live attendance by department · click to filter</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {departments.map((dept) => (
                  <Link
                    key={dept.id}
                    href={`/employees?dept=${dept.id}`}
                    className="block space-y-2 rounded-lg p-2 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{dept.name}</span>
                      <span className="text-muted-foreground">
                        {dept.pct}% ({dept.count})
                        {dept.late > 0 && (
                          <span className="ml-1 text-chart-4">· {dept.late} late</span>
                        )}
                      </span>
                    </div>
                    <Progress value={dept.pct} className="h-2" />
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Audit Log</CardTitle>
                  <CardDescription>Recent workforce activity</CardDescription>
                </div>
                <Button variant="link" size="sm" className="h-auto p-0" asChild>
                  <Link href="/analytics">View all</Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[280px] px-4">
                  <div className="space-y-4 pb-4">
                    {auditLog.map((entry, index) => (
                      <div key={entry.name + entry.ago + index}>
                        <div className="flex gap-3">
                          <Avatar className="size-9">
                            <AvatarImage src={entry.photo} alt={entry.name} />
                            <AvatarFallback>{entry.name[0]}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-sm leading-snug">
                              <span className="font-semibold">{entry.name}</span> {entry.action}{" "}
                              {entry.time && (
                                <span className="text-muted-foreground">{entry.time}</span>
                              )}
                              {entry.detail && (
                                <Badge variant="secondary" className="ml-1">
                                  {entry.detail}
                                </Badge>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {entry.dept} · {entry.ago}
                            </p>
                          </div>
                        </div>
                        {index < auditLog.length - 1 && <Separator className="mt-4" />}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
