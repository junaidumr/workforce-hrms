import {
  AlertTriangle,
  ClipboardList,
  Download,
  Filter,
  HeartPulse,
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeaveActions } from "@/components/LeaveActions";
import { getCurrentUser, getLeavePageData } from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { SystemRole } from "@prisma/client";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function WorkflowStatus({ stage }: { stage: string }) {
  const stages = ["Manager", "HR Review", "Finance"];
  const activeIndex = stages.indexOf(stage);
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        {stages.map((_, i) => (
          <div
            key={i}
            className={cn(
              "size-2.5 rounded-full",
              i < activeIndex
                ? "bg-chart-1"
                : i === activeIndex
                  ? "animate-pulse bg-muted-foreground"
                  : "bg-muted"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-muted-foreground">{stage}</span>
    </div>
  );
}

export default async function LeavePage() {
  await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const [data, currentUser] = await Promise.all([getLeavePageData(), getCurrentUser()]);

  return (
    <>
      <Header
        title="Leave Management"
        description="Review pending approvals and monitor workforce availability"
        searchPlaceholder="Search leave records..."
        userAvatar={currentUser?.photo}
        userName={currentUser?.name}
      />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="size-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="size-4" />
              Export PDF
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="On Leave"
              value={data.stats.onLeave}
              trend="+2.4% vs LY"
              trendUp
              icon={Users}
            />
            <StatCard
              label="Pending Approvals"
              value={data.stats.pendingApprovals}
              trend="Needs review"
              icon={ClipboardList}
              variant="warning"
            />
            <StatCard
              label="Medical Leave Rate"
              value={data.stats.medicalRate}
              trend="Within target"
              icon={HeartPulse}
              variant="success"
            />
            <StatCard
              label="Short Staffed"
              value={data.stats.shortStaffed}
              trend="Critical"
              trendUp={false}
              icon={AlertTriangle}
              variant="destructive"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Pending Leave Requests</CardTitle>
                  <CardDescription>
                    Employee leave requests awaiting your approval
                    {data.isSuperAdmin && data.totalPendingInSystem > data.pendingCount
                      ? ` · ${data.totalPendingInSystem} total in system`
                      : ""}
                  </CardDescription>
                </div>
                <Badge>{data.pendingCount} Pending</Badge>
              </CardHeader>
              <CardContent className="p-0">
                {data.leaveRequests.length === 0 ? (
                  <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                    No pending leave requests right now.
                  </p>
                ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Employee</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-6 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.leaveRequests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell className="pl-6">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8">
                              <AvatarImage src={req.photo} alt={req.name} />
                              <AvatarFallback>{req.name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{req.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {req.role} · {req.department}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={req.type === "Vacation" ? "secondary" : "outline"}>
                            {req.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{req.duration}</p>
                          <p className="text-xs text-muted-foreground">{req.days}</p>
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate text-sm text-muted-foreground">
                          {req.reason ?? "—"}
                        </TableCell>
                        <TableCell>
                          <WorkflowStatus stage={req.stage} />
                        </TableCell>
                        <TableCell className="pr-6">
                          <LeaveActions requestId={req.id} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6 lg:col-span-4">
              <Card>
                <CardHeader>
                  <CardTitle>Leave Calendar</CardTitle>
                  <CardDescription>Teams currently on leave</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {data.leaveCalendar.map((item) => (
                    <div key={item.dept} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{item.dept}</span>
                      <div className="flex items-center gap-2">
                        <span className={cn("size-2 rounded-full", item.color)} />
                        <span className="text-sm text-muted-foreground">
                          {item.count} on leave
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Policy Reminders</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.policies.map((policy, i) => (
                    <div key={policy}>
                      <p className="text-sm text-muted-foreground">{policy}</p>
                      {i < data.policies.length - 1 && <Separator className="mt-3" />}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
