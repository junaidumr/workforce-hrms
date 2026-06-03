"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  Building2,
  Calendar,
  Clock,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { Header } from "@/components/Header";
import { changePasswordAction, checkInAction, checkOutAction, updateProfileAction } from "@/lib/actions";
import type { getPortalProfileData } from "@/lib/queries";
import {
  generateCompliantPassword,
  scorePasswordStrength,
} from "@/lib/settings";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type ProfileData = NonNullable<Awaited<ReturnType<typeof getPortalProfileData>>>;

type PortalProfileClientProps = {
  data: ProfileData;
};

type Tab = "profile" | "security" | "activity";

export function PortalProfileClient({ data }: PortalProfileClientProps) {
  const router = useRouter();
  const { user, stats, today: initialToday, leaveBalances, recentLeave, recentAttendance, notifications, passwordPolicy } =
    data;

  const [today, setToday] = useState(initialToday);
  const [attendanceError, setAttendanceError] = useState("");

  const [tab, setTab] = useState<Tab>("profile");
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [location, setLocation] = useState(user.location);
  const [photo, setPhoto] = useState(user.photo);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [pending, startTransition] = useTransition();

  const passwordStrength = useMemo(
    () => scorePasswordStrength(newPassword, passwordPolicy),
    [newPassword, passwordPolicy]
  );

  function handleAttendanceToggle() {
    setAttendanceError("");
    startTransition(async () => {
      const result = today.checkedIn && !today.checkOut
        ? await checkOutAction()
        : await checkInAction();

      if ("error" in result && result.error) {
        setAttendanceError(result.error);
        return;
      }

      if (today.checkedIn && !today.checkOut && "hours" in result) {
        setToday((t) => ({
          ...t,
          checkOut: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
          hours: result.hours as string,
        }));
      } else if ("record" in result && result.record) {
        setToday({
          checkedIn: true,
          checkIn: result.record.checkIn,
          checkOut: result.record.checkOut,
          status: result.late ? "Late" : "On-Time",
          hours: result.record.hours,
        });
      }

      router.refresh();
    });
  }

  const canCheckOut = today.checkedIn && !today.checkOut;
  const canCheckIn = !today.checkedIn;

  function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileError("");
    const formData = new FormData();
    formData.set("phone", phone);
    formData.set("address", address);
    formData.set("location", location);
    formData.set("photo", photo);

    startTransition(async () => {
      await updateProfileAction(formData);
      setProfileMsg("Profile updated successfully");
    });
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (passwordStrength.score < 100) {
      setPasswordError("Password does not meet policy requirements");
      return;
    }

    startTransition(async () => {
      const result = await changePasswordAction(currentPassword, newPassword);
      if (result.error) {
        setPasswordError(result.error);
        return;
      }
      setPasswordMsg("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    });
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Lock },
    { id: "activity", label: "Activity", icon: Clock },
  ];

  return (
    <>
      <Header
        title="My Profile"
        description="Manage your account, security, and work activity"
        searchPlaceholder="Search resources..."
        userAvatar={photo || user.photo}
        userName={user.name}
      />
      <main className="flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 sm:p-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <Avatar className="size-24 border-4 border-background shadow-md">
                    <AvatarImage src={photo || user.photo} alt={user.name} />
                    <AvatarFallback className="text-2xl">{user.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold">{user.name}</h2>
                      <Badge variant="secondary">{user.status}</Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {user.role} · {user.department}
                    </p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Badge variant="outline">{user.employmentType}</Badge>
                      <Badge variant="outline">ID #{user.id}</Badge>
                      {today.checkedIn && (
                        <Badge className="gap-1 bg-chart-1/15 text-chart-1 hover:bg-chart-1/20">
                          <BadgeCheck className="size-3" />
                          Checked in {today.checkIn}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/portal">Portal home</Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/portal/leave">My leave</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Attendance rate", value: `${stats.attendanceRate}%`, sub: "This month" },
              { label: "Hours logged", value: stats.totalHours, sub: `${stats.presentDays} days present` },
              { label: "Late arrivals", value: String(stats.lateDays), sub: "This month" },
              { label: "Performance", value: `${user.performanceScore}%`, sub: "Score" },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent className="pt-4">
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-1 rounded-lg border p-1">
            {tabs.map((t) => (
              <Button
                key={t.id}
                type="button"
                variant={tab === t.id ? "secondary" : "ghost"}
                size="sm"
                className="flex-1 gap-2"
                onClick={() => setTab(t.id)}
              >
                <t.icon className="size-4" />
                {t.label}
              </Button>
            ))}
          </div>

          {tab === "profile" && (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="space-y-6 lg:col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                    <CardDescription>Update how your team can reach you</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleProfileSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="photo">Profile photo URL</Label>
                        <Input
                          id="photo"
                          value={photo}
                          onChange={(e) => setPhoto(e.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone</Label>
                          <div className="relative">
                            <Phone className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                            <Input
                              id="phone"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="pl-9"
                              placeholder="+92 300 1234567"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="location">Work location</Label>
                          <div className="relative">
                            <MapPin className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                            <Input
                              id="location"
                              value={location}
                              onChange={(e) => setLocation(e.target.value)}
                              className="pl-9"
                              placeholder="Office / Remote"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">Home address</Label>
                        <Input
                          id="address"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Street, city, country"
                        />
                      </div>
                      {profileError && (
                        <p className="text-sm text-destructive">{profileError}</p>
                      )}
                      {profileMsg && (
                        <p className="text-sm text-chart-1">{profileMsg}</p>
                      )}
                      <Button type="submit" disabled={pending}>
                        {pending ? "Saving..." : "Save changes"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Leave balances</CardTitle>
                    <CardDescription>Your remaining time off</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {leaveBalances.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No leave balances configured.</p>
                    ) : (
                      leaveBalances.map((b) => (
                        <div key={b.type} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{b.type}</span>
                            <span className="text-muted-foreground">
                              {b.remaining} of {b.total} days left
                            </span>
                          </div>
                          <Progress value={b.pct} className="h-2" />
                        </div>
                      ))
                    )}
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/portal/leave">Request leave →</Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6 lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Work details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <InfoRow icon={Building2} label="Department" value={user.department} />
                    <InfoRow icon={User} label="Manager" value={user.manager} />
                    <InfoRow icon={Calendar} label="Joined" value={user.joinedAt} />
                    <InfoRow icon={Mail} label="Email" value={user.email} />
                    {user.managerEmail && (
                      <Button variant="link" className="h-auto p-0 text-xs" asChild>
                        <a href={`mailto:${user.managerEmail}`}>Email manager</a>
                      </Button>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Today</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">Status</p>
                      <Badge
                        variant={
                          today.status === "On-Time"
                            ? "secondary"
                            : today.status === "Late"
                              ? "outline"
                              : "destructive"
                        }
                      >
                        {today.status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Check-in</p>
                      <p className="font-medium">{today.checkIn ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Check-out</p>
                      <p className="font-medium">{today.checkOut ?? "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Hours</p>
                      <p className="font-mono font-medium">{today.hours}</p>
                    </div>
                  </CardContent>
                  <CardContent className="border-t pt-4">
                    {attendanceError && (
                      <p className="mb-2 text-sm text-destructive">{attendanceError}</p>
                    )}
                    {canCheckIn && (
                      <Button className="w-full" disabled={pending} onClick={handleAttendanceToggle}>
                        {pending ? "Checking in..." : "Check in now"}
                      </Button>
                    )}
                    {canCheckOut && (
                      <Button className="w-full" variant="outline" disabled={pending} onClick={handleAttendanceToggle}>
                        {pending ? "Checking out..." : "Check out"}
                      </Button>
                    )}
                    {today.checkedIn && today.checkOut && (
                      <p className="text-center text-xs text-muted-foreground">Shift complete for today</p>
                    )}
                  </CardContent>
                </Card>

                {stats.unreadNotifications > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Bell className="size-4" />
                        Notifications
                        <Badge variant="secondary">{stats.unreadNotifications}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {notifications.slice(0, 3).map((n) => (
                        <div key={n.id} className="rounded-lg bg-muted/50 p-2 text-sm">
                          <p className="font-medium">{n.title}</p>
                          <p className="text-xs text-muted-foreground">{n.createdAt}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}

          {tab === "security" && (
            <Card className="mx-auto max-w-lg">
              <CardHeader>
                <CardTitle>Change password</CardTitle>
                <CardDescription>
                  Min {passwordPolicy.minLength} characters
                  {passwordPolicy.requireUppercase && ", uppercase"}
                  {passwordPolicy.requireNumber && ", number"}
                  {passwordPolicy.requireSpecial && ", special character"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current">Current password</Label>
                    <PasswordInput
                      id="current"
                      value={currentPassword}
                      onChange={setCurrentPassword}
                      show={showPasswords}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="new">New password</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 text-xs"
                        onClick={() => setNewPassword(generateCompliantPassword(passwordPolicy))}
                      >
                        <Sparkles className="size-3.5" />
                        Generate
                      </Button>
                    </div>
                    <PasswordInput
                      id="new"
                      value={newPassword}
                      onChange={setNewPassword}
                      show={showPasswords}
                    />
                  </div>
                  {newPassword && (
                    <PasswordStrength strength={passwordStrength} />
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="confirm">Confirm new password</Label>
                    <PasswordInput
                      id="confirm"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      show={showPasswords}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={showPasswords}
                      onChange={(e) => setShowPasswords(e.target.checked)}
                      className="size-4 rounded"
                    />
                    Show passwords
                  </label>
                  {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
                  {passwordMsg && <p className="text-sm text-chart-1">{passwordMsg}</p>}
                  <Button type="submit" disabled={pending}>
                    {pending ? "Updating..." : "Update password"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === "activity" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Recent attendance</CardTitle>
                  <CardDescription>Last 7 check-ins this month</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>In</TableHead>
                        <TableHead>Out</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentAttendance.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                            No attendance records this month
                          </TableCell>
                        </TableRow>
                      ) : (
                        recentAttendance.map((r) => (
                          <TableRow key={r.date}>
                            <TableCell className="text-xs">{r.date}</TableCell>
                            <TableCell className="font-mono text-xs">{r.checkIn}</TableCell>
                            <TableCell className="font-mono text-xs">{r.checkOut}</TableCell>
                            <TableCell>
                              <Badge variant={r.status === "Absent" ? "destructive" : "secondary"} className="text-[10px]">
                                {r.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs">{r.hours}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
                <CardContent className="border-t pt-4">
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/portal/attendance">Full attendance history →</Link>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Leave history</CardTitle>
                  <CardDescription>
                    {stats.pendingLeave > 0
                      ? `${stats.pendingLeave} pending request${stats.pendingLeave !== 1 ? "s" : ""}`
                      : "Your recent leave requests"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recentLeave.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No leave requests yet.</p>
                  ) : (
                    recentLeave.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-lg border p-3 text-sm"
                      >
                        <div>
                          <p className="font-medium">{r.type}</p>
                          <p className="text-xs text-muted-foreground">
                            {r.startDate} – {r.endDate} · {r.days} day{r.days !== 1 ? "s" : ""}
                          </p>
                        </div>
                        <Badge
                          variant={
                            r.status === "APPROVED"
                              ? "secondary"
                              : r.status === "PENDING"
                                ? "outline"
                                : "destructive"
                          }
                        >
                          {r.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 text-muted-foreground" />
      <div>
        <p className="text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  show,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pr-10"
        required
      />
    </div>
  );
}

function PasswordStrength({
  strength,
}: {
  strength: ReturnType<typeof scorePasswordStrength>;
}) {
  return (
    <div className="space-y-2 rounded-lg bg-muted/40 p-3">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">Strength</span>
        <span
          className={cn(
            "font-medium",
            strength.score === 100 ? "text-chart-1" : "text-chart-4"
          )}
        >
          {strength.score}%
        </span>
      </div>
      <Progress value={strength.score} className="h-1.5" />
      <ul className="grid gap-1 sm:grid-cols-2">
        {strength.checks.map((c) => (
          <li key={c.label} className={cn("text-xs", c.passed ? "text-chart-1" : "text-muted-foreground")}>
            {c.passed ? "✓" : "○"} {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
