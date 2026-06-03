import {
  ArrowRight,
  BarChart3,
  Clock,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  Users,
} from "lucide-react";
import { Header } from "@/components/Header";
import { StatCard } from "@/components/StatCard";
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
import { Separator } from "@/components/ui/separator";
import { getAnalyticsData, getCurrentUser } from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { SystemRole } from "@prisma/client";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const intensityClass = [
  "bg-chart-1/10",
  "bg-chart-1/20",
  "bg-chart-1/35",
  "bg-chart-1/50",
  "bg-chart-1/70",
  "bg-chart-1",
];

export default async function AnalyticsPage() {
  await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const [data, currentUser] = await Promise.all([getAnalyticsData(), getCurrentUser()]);

  return (
    <>
      <Header
        title="Advanced Analytics"
        description="AI-powered workforce intelligence"
        searchPlaceholder="Search insights..."
        userAvatar={currentUser?.photo}
        userName={currentUser?.name}
      />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="relative overflow-hidden lg:col-span-4">
              <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-chart-1/10 blur-2xl" />
              <CardHeader>
                <Badge variant="secondary" className="w-fit gap-1">
                  <Sparkles className="size-3" />
                  AI Intelligence
                </Badge>
                <CardTitle className="text-2xl leading-tight">
                  Morning Insights Brief
                </CardTitle>
                <CardDescription>
                  Auto-generated summary for your leadership team
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-3 rounded-lg border bg-muted/40 p-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-chart-1/10">
                    <TrendingUp className="size-4 text-chart-1" />
                  </div>
                  <p className="text-sm leading-relaxed">
                    Productivity is up{" "}
                    <span className="font-semibold text-chart-1">
                      {data.insights.productivityChange}%
                    </span>{" "}
                    in Engineering compared to last sprint.
                  </p>
                </div>
                <div className="flex gap-3 rounded-lg border bg-muted/40 p-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-destructive/10">
                    <TriangleAlert className="size-4 text-destructive" />
                  </div>
                  <p className="text-sm leading-relaxed">
                    Predicted{" "}
                    <span className="font-semibold text-destructive">
                      {data.insights.predictedAbsenteeism}% absenteeism
                    </span>{" "}
                    for Monday based on local transit trends.
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="ghost" className="gap-2 px-0 hover:bg-transparent">
                  View Full Report
                  <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </Card>

            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Predictive Attendance</CardTitle>
                  <CardDescription>Actual vs. ML forecasted attendance</CardDescription>
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-chart-1" />
                    Actual
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full border-2 border-dashed border-chart-1" />
                    Predicted
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="relative h-64 w-full">
                  <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 800 280">
                    <defs>
                      <linearGradient id="analytics-fill" x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.12" />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[70, 140, 210].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        x2="800"
                        y1={y}
                        y2={y}
                        stroke="var(--border)"
                        strokeWidth="1"
                      />
                    ))}
                    <path
                      d="M0,240 Q100,200 200,180 T400,120 T600,150 T800,80 V280 H0 Z"
                      fill="url(#analytics-fill)"
                    />
                    <path
                      d="M0,240 Q100,200 200,180 T400,120 T600,150 T800,80"
                      fill="none"
                      stroke="var(--chart-1)"
                      strokeLinecap="round"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M0,245 Q100,210 200,190 T400,140 T600,160 T800,100"
                      fill="none"
                      stroke="var(--chart-1)"
                      strokeDasharray="8 4"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </CardContent>
              <CardFooter className="justify-between text-xs uppercase tracking-wider text-muted-foreground">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </CardFooter>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Attendance Density</CardTitle>
                  <CardDescription>Peak hours by day of week</CardDescription>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Low</span>
                  <div className="flex gap-1">
                    {intensityClass.slice(0, 5).map((cls) => (
                      <div key={cls} className={cn("size-3 rounded-sm", cls)} />
                    ))}
                  </div>
                  <span>Peak</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-[auto_1fr] gap-4">
                  <div className="flex flex-col justify-between py-1 text-xs font-medium uppercase text-muted-foreground">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                      <span key={d} className="h-8 leading-8">
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {data.heatmapData.map((row, rowIndex) => (
                      <div key={rowIndex} className="grid grid-cols-12 gap-1.5">
                        {row.map((value, colIndex) => (
                          <div
                            key={colIndex}
                            className={cn(
                              "h-8 rounded-sm transition-colors",
                              intensityClass[Math.min(value - 1, intensityClass.length - 1)]
                            )}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-12 gap-1.5 pl-10 text-[10px] uppercase text-muted-foreground">
                  {["8a", "10a", "12p", "2p", "4p", "6p", "8p", "10p", "12a", "2a", "4a", "6a"].map(
                    (t) => (
                      <span key={t} className="text-center">
                        {t}
                      </span>
                    )
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col xl:col-span-5">
              <CardHeader>
                <CardTitle>Department Productivity</CardTitle>
                <CardDescription>Multi-series efficiency analysis</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-end">
                <div className="flex h-52 items-end justify-between gap-4">
                  {data.departments.map((dept) => (
                    <div
                      key={dept.label}
                      className="group flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex w-full flex-col items-center justify-end gap-1">
                        <div
                          className="w-full rounded-t-md bg-chart-1/30 transition-all group-hover:bg-chart-1/40"
                          style={{ height: `${dept.utilization * 3}px` }}
                        />
                        <div
                          className="w-full rounded-t-md bg-chart-1 transition-all group-hover:brightness-110"
                          style={{ height: `${dept.efficiency * 3}px` }}
                        />
                      </div>
                      <span className="text-xs font-medium uppercase text-muted-foreground">
                        {dept.label}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="justify-between border-t pt-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full bg-chart-1" />
                  Efficiency
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="size-2 rounded-full bg-chart-1/30" />
                  Utilization
                </div>
              </CardFooter>
            </Card>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Headcount"
              value={data.stats.headcount}
              trend="+2.4%"
              trendUp
              icon={Users}
            />
            <StatCard
              label="Avg. Attendance"
              value={data.stats.avgAttendance}
              trend="+1.1%"
              trendUp
              icon={BarChart3}
              variant="success"
            />
            <StatCard
              label="Leave Rate"
              value={data.stats.leaveRate}
              trend="-0.3%"
              trendUp={false}
              icon={TrendingUp}
            />
            <StatCard
              label="Overtime Hours"
              value={data.stats.overtimeHours}
              trend="+12%"
              trendUp
              icon={Clock}
              variant="warning"
            />
          </div>
        </div>
      </main>
    </>
  );
}
