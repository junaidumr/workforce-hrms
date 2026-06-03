"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  Database,
  Download,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Webhook,
} from "lucide-react";
import {
  addHolidayAction,
  deleteHolidayAction,
  exportSettingsAction,
  purgeOldAuditLogsAction,
  updateAdvancedSettingsAction,
  updateCompanyProfileAction,
  updateNotificationSettingsAction,
  updatePasswordPolicyAction,
  updateSecuritySettingsAction,
  updateWorkHoursAction,
} from "@/lib/settings-actions";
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
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export type SerializedSettings = {
  id: string;
  companyName: string;
  companyAddress: string | null;
  companyLogoUrl: string | null;
  timezone: string;
  workStartHour: number;
  workStartMinute: number;
  workEndHour: number;
  workEndMinute: number;
  lateGraceMinutes: number;
  emailAlertsEnabled: boolean;
  emailOnLeaveRequest: boolean;
  emailOnLateArrival: boolean;
  emailOnLeaveApproved: boolean;
  smsRemindersEnabled: boolean;
  smsReminderMinutesBefore: number;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  require2faForAdmins: boolean;
  sessionTimeoutMinutes: number;
  allowRemoteCheckIn: boolean;
  autoMarkAbsentAfterHours: number;
  maxLeaveDaysPerRequest: number;
  defaultAnnualLeaveDays: number;
  defaultSickLeaveDays: number;
  auditLogRetentionDays: number;
  webhookUrl: string | null;
  updatedAt: string;
};

export type SerializedHoliday = {
  id: string;
  name: string;
  date: string;
  isRecurring: boolean;
};

type SettingKey =
  | "company-profile"
  | "work-hours"
  | "holidays"
  | "email-alerts"
  | "sms-reminders"
  | "password-policy"
  | "two-factor"
  | "attendance-rules"
  | "leave-defaults"
  | "data-compliance"
  | "integrations";

type SettingItem = {
  key: SettingKey;
  icon: LucideIcon;
  label: string;
  description: string;
  badge?: string;
};

type SettingsPanelProps = {
  settings: SerializedSettings;
  holidays: SerializedHoliday[];
};

const TIMEZONES = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
];

const sections: { title: string; description: string; items: SettingItem[] }[] = [
  {
    title: "Organization",
    description: "Company-wide defaults and branding",
    items: [
      {
        key: "company-profile",
        icon: Building2,
        label: "Company Profile",
        description: "Name, logo, and address",
      },
      {
        key: "work-hours",
        icon: Clock,
        label: "Work Hours",
        description: "Default shift and timezone",
      },
      {
        key: "holidays",
        icon: CalendarDays,
        label: "Holidays",
        description: "Public holiday calendar",
      },
    ],
  },
  {
    title: "Notifications",
    description: "How your team stays informed",
    items: [
      {
        key: "email-alerts",
        icon: Bell,
        label: "Email Alerts",
        description: "Leave and attendance notifications",
      },
      {
        key: "sms-reminders",
        icon: Smartphone,
        label: "SMS Reminders",
        description: "Check-in reminders before shift",
      },
    ],
  },
  {
    title: "Security",
    description: "Access controls and authentication",
    items: [
      {
        key: "password-policy",
        icon: Lock,
        label: "Password Policy",
        description: "Minimum requirements and session timeout",
      },
      {
        key: "two-factor",
        icon: ShieldCheck,
        label: "Two-Factor Auth",
        description: "Require 2FA for admins",
      },
    ],
  },
  {
    title: "Advanced",
    description: "Attendance rules, leave defaults, and compliance",
    items: [
      {
        key: "attendance-rules",
        icon: SlidersHorizontal,
        label: "Attendance Rules",
        description: "Remote check-in and absence thresholds",
      },
      {
        key: "leave-defaults",
        icon: CalendarDays,
        label: "Leave Defaults",
        description: "New employee balances and request limits",
      },
      {
        key: "data-compliance",
        icon: Database,
        label: "Data & Compliance",
        description: "Audit retention and export",
      },
      {
        key: "integrations",
        icon: Webhook,
        label: "Webhooks",
        description: "Outbound event notifications",
      },
    ],
  },
];

function SettingsModal({
  title,
  description,
  open,
  onClose,
  children,
  wide,
}: {
  title: string;
  description?: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className={cn(
          "max-h-[90vh] w-full overflow-y-auto rounded-xl border bg-background p-6 shadow-xl",
          wide ? "max-w-2xl" : "max-w-md"
        )}
      >
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-4">{children}</div>
        <div className="mt-4 flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-4 rounded border-input"
      />
    </label>
  );
}

function formatTime(h: number, m: number) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function SettingsPanel({ settings: initial, holidays: initialHolidays }: SettingsPanelProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [holidays, setHolidays] = useState(initialHolidays);
  const [active, setActive] = useState<SettingKey | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [pending, startTransition] = useTransition();

  const [companyName, setCompanyName] = useState(initial.companyName);
  const [companyAddress, setCompanyAddress] = useState(initial.companyAddress ?? "");
  const [companyLogoUrl, setCompanyLogoUrl] = useState(initial.companyLogoUrl ?? "");

  const [timezone, setTimezone] = useState(initial.timezone);
  const [workStartHour, setWorkStartHour] = useState(initial.workStartHour);
  const [workStartMinute, setWorkStartMinute] = useState(initial.workStartMinute);
  const [workEndHour, setWorkEndHour] = useState(initial.workEndHour);
  const [workEndMinute, setWorkEndMinute] = useState(initial.workEndMinute);
  const [lateGraceMinutes, setLateGraceMinutes] = useState(initial.lateGraceMinutes);

  const [holidayName, setHolidayName] = useState("");
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayRecurring, setHolidayRecurring] = useState(false);

  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(initial.emailAlertsEnabled);
  const [emailOnLeaveRequest, setEmailOnLeaveRequest] = useState(initial.emailOnLeaveRequest);
  const [emailOnLateArrival, setEmailOnLateArrival] = useState(initial.emailOnLateArrival);
  const [emailOnLeaveApproved, setEmailOnLeaveApproved] = useState(initial.emailOnLeaveApproved);
  const [smsRemindersEnabled, setSmsRemindersEnabled] = useState(initial.smsRemindersEnabled);
  const [smsReminderMinutesBefore, setSmsReminderMinutesBefore] = useState(
    initial.smsReminderMinutesBefore
  );

  const [passwordMinLength, setPasswordMinLength] = useState(initial.passwordMinLength);
  const [passwordRequireUppercase, setPasswordRequireUppercase] = useState(
    initial.passwordRequireUppercase
  );
  const [passwordRequireNumber, setPasswordRequireNumber] = useState(initial.passwordRequireNumber);
  const [passwordRequireSpecial, setPasswordRequireSpecial] = useState(
    initial.passwordRequireSpecial
  );
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState(initial.sessionTimeoutMinutes);
  const [require2faForAdmins, setRequire2faForAdmins] = useState(initial.require2faForAdmins);

  const [allowRemoteCheckIn, setAllowRemoteCheckIn] = useState(initial.allowRemoteCheckIn);
  const [autoMarkAbsentAfterHours, setAutoMarkAbsentAfterHours] = useState(
    initial.autoMarkAbsentAfterHours
  );
  const [maxLeaveDaysPerRequest, setMaxLeaveDaysPerRequest] = useState(
    initial.maxLeaveDaysPerRequest
  );
  const [defaultAnnualLeaveDays, setDefaultAnnualLeaveDays] = useState(
    initial.defaultAnnualLeaveDays
  );
  const [defaultSickLeaveDays, setDefaultSickLeaveDays] = useState(initial.defaultSickLeaveDays);
  const [auditLogRetentionDays, setAuditLogRetentionDays] = useState(
    initial.auditLogRetentionDays
  );
  const [webhookUrl, setWebhookUrl] = useState(initial.webhookUrl ?? "");

  function closeModal() {
    setActive(null);
    setError("");
  }

  function onSuccess(message: string) {
    setFeedback(message);
    closeModal();
    router.refresh();
  }

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sections;
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            section.title.toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.items.length > 0);
  }, [search]);

  const upcomingHolidays = holidays.filter((h) => h.date >= new Date().toISOString().split("T")[0]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">System overview</CardTitle>
          <CardDescription>
            Last updated {new Date(settings.updatedAt).toLocaleString()}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-muted-foreground">Company</p>
            <p className="font-medium">{settings.companyName}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-muted-foreground">Work day</p>
            <p className="font-medium">
              {formatTime(settings.workStartHour, settings.workStartMinute)} –{" "}
              {formatTime(settings.workEndHour, settings.workEndMinute)} ({settings.timezone})
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-muted-foreground">Security</p>
            <p className="font-medium">
              {settings.require2faForAdmins ? "2FA required for admins" : "2FA optional"} · min{" "}
              {settings.passwordMinLength} chars
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-muted-foreground">Holidays</p>
            <p className="font-medium">
              {holidays.length} total · {upcomingHolidays.length} upcoming
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="relative">
        <Input
          placeholder="Search settings..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-3"
        />
      </div>

      {feedback && (
        <p className="rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
          {feedback}
        </p>
      )}

      {filteredSections.map((section) => (
        <Card key={section.title}>
          <CardHeader className="pb-4">
            <CardTitle>{section.title}</CardTitle>
            <CardDescription>{section.description}</CardDescription>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <div className="px-2">
              {section.items.map((item, itemIndex) => (
                <div key={item.key}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-4 rounded-lg px-3 py-4 text-left"
                    onClick={() => {
                      setError("");
                      setActive(item.key);
                    }}
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <item.icon className="size-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.label}</p>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Button>
                  {itemIndex < section.items.length - 1 && <Separator className="mx-3" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {filteredSections.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">No settings match your search.</p>
      )}

      {/* Company Profile */}
      <SettingsModal
        title="Company Profile"
        open={active === "company-profile"}
        onClose={closeModal}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateCompanyProfileAction({
                companyName,
                companyAddress,
                companyLogoUrl,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({
                ...s,
                companyName,
                companyAddress: companyAddress || null,
                companyLogoUrl: companyLogoUrl || null,
              }));
              onSuccess("Company profile saved");
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="companyName">Company name</Label>
            <Input id="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyAddress">Address</Label>
            <Input id="companyAddress" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyLogoUrl">Logo URL</Label>
            <Input id="companyLogoUrl" value={companyLogoUrl} onChange={(e) => setCompanyLogoUrl(e.target.value)} placeholder="https://..." />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : "Save changes"}
          </Button>
        </form>
      </SettingsModal>

      {/* Work Hours */}
      <SettingsModal title="Work Hours" open={active === "work-hours"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateWorkHoursAction({
                timezone,
                workStartHour,
                workStartMinute,
                workEndHour,
                workEndMinute,
                lateGraceMinutes,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({
                ...s,
                timezone,
                workStartHour,
                workStartMinute,
                workEndHour,
                workEndMinute,
                lateGraceMinutes,
              }));
              onSuccess("Work hours updated — check-in late rules now use these values");
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Start hour</Label>
              <Input type="number" min={0} max={23} value={workStartHour} onChange={(e) => setWorkStartHour(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Start minute</Label>
              <Input type="number" min={0} max={59} value={workStartMinute} onChange={(e) => setWorkStartMinute(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>End hour</Label>
              <Input type="number" min={0} max={23} value={workEndHour} onChange={(e) => setWorkEndHour(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>End minute</Label>
              <Input type="number" min={0} max={59} value={workEndMinute} onChange={(e) => setWorkEndMinute(Number(e.target.value))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Late grace (minutes after start)</Label>
            <Input type="number" min={0} max={120} value={lateGraceMinutes} onChange={(e) => setLateGraceMinutes(Number(e.target.value))} />
            <p className="text-xs text-muted-foreground">
              Check-ins after {formatTime(workStartHour, workStartMinute)} + {lateGraceMinutes}m are marked late.
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : "Save work hours"}
          </Button>
        </form>
      </SettingsModal>

      {/* Holidays */}
      <SettingsModal title="Holiday Calendar" open={active === "holidays"} onClose={closeModal} wide>
        <form
          className="mb-4 flex flex-wrap gap-2 border-b pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await addHolidayAction({
                name: holidayName,
                date: holidayDate,
                isRecurring: holidayRecurring,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setHolidayName("");
              setHolidayDate("");
              setHolidayRecurring(false);
              setError("");
              onSuccess("Holiday added");
            });
          }}
        >
          <Input className="flex-1 min-w-[140px]" placeholder="Holiday name" value={holidayName} onChange={(e) => setHolidayName(e.target.value)} required />
          <Input type="date" className="w-[160px]" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} required />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={holidayRecurring} onChange={(e) => setHolidayRecurring(e.target.checked)} />
            Yearly
          </label>
          <Button type="submit" disabled={pending}>
            Add
          </Button>
        </form>
        {error && <p className="mb-2 text-sm text-destructive">{error}</p>}
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {holidays.length === 0 && (
            <li className="text-sm text-muted-foreground">No holidays configured yet.</li>
          )}
          {holidays.map((h) => (
            <li key={h.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">{h.name}</p>
                <p className="text-xs text-muted-foreground">
                  {h.date}
                  {h.isRecurring ? " · repeats yearly" : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteHolidayAction(h.id);
                    setHolidays((list) => list.filter((x) => x.id !== h.id));
                    onSuccess("Holiday removed");
                  })
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </SettingsModal>

      {/* Email */}
      <SettingsModal title="Email Alerts" open={active === "email-alerts"} onClose={closeModal}>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateNotificationSettingsAction({
                emailAlertsEnabled,
                emailOnLeaveRequest,
                emailOnLateArrival,
                emailOnLeaveApproved,
                smsRemindersEnabled,
                smsReminderMinutesBefore,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({
                ...s,
                emailAlertsEnabled,
                emailOnLeaveRequest,
                emailOnLateArrival,
                emailOnLeaveApproved,
              }));
              onSuccess("Email notification settings saved");
            });
          }}
        >
          <ToggleRow id="emailMaster" label="Enable email alerts" checked={emailAlertsEnabled} onChange={setEmailAlertsEnabled} />
          <Separator />
          <ToggleRow id="emailLeave" label="New leave requests" checked={emailOnLeaveRequest} onChange={setEmailOnLeaveRequest} />
          <ToggleRow id="emailLate" label="Late arrivals" checked={emailOnLateArrival} onChange={setEmailOnLateArrival} />
          <ToggleRow id="emailApproved" label="Leave approved/rejected" checked={emailOnLeaveApproved} onChange={setEmailOnLeaveApproved} />
          <p className="text-xs text-muted-foreground pt-2">
            In-app notifications are always sent; email delivery requires SMTP configuration in production.
          </p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="mt-4 w-full" disabled={pending}>
            Save email settings
          </Button>
        </form>
      </SettingsModal>

      {/* SMS */}
      <SettingsModal title="SMS Reminders" open={active === "sms-reminders"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateNotificationSettingsAction({
                emailAlertsEnabled,
                emailOnLeaveRequest,
                emailOnLateArrival,
                emailOnLeaveApproved,
                smsRemindersEnabled,
                smsReminderMinutesBefore,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({ ...s, smsRemindersEnabled, smsReminderMinutesBefore }));
              onSuccess("SMS reminder settings saved");
            });
          }}
        >
          <ToggleRow id="smsEnabled" label="Enable SMS check-in reminders" checked={smsRemindersEnabled} onChange={setSmsRemindersEnabled} />
          <div className="space-y-2">
            <Label>Remind before shift (minutes)</Label>
            <Input type="number" min={5} max={180} value={smsReminderMinutesBefore} onChange={(e) => setSmsReminderMinutesBefore(Number(e.target.value))} disabled={!smsRemindersEnabled} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save SMS settings
          </Button>
        </form>
      </SettingsModal>

      {/* Password */}
      <SettingsModal title="Password Policy" open={active === "password-policy"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updatePasswordPolicyAction({
                passwordMinLength,
                passwordRequireUppercase,
                passwordRequireNumber,
                passwordRequireSpecial,
                sessionTimeoutMinutes,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({
                ...s,
                passwordMinLength,
                passwordRequireUppercase,
                passwordRequireNumber,
                passwordRequireSpecial,
                sessionTimeoutMinutes,
              }));
              onSuccess("Password policy updated for new user creation");
            });
          }}
        >
          <div className="space-y-2">
            <Label>Minimum length</Label>
            <Input type="number" min={6} max={32} value={passwordMinLength} onChange={(e) => setPasswordMinLength(Number(e.target.value))} />
          </div>
          <ToggleRow id="pwUpper" label="Require uppercase" checked={passwordRequireUppercase} onChange={setPasswordRequireUppercase} />
          <ToggleRow id="pwNum" label="Require number" checked={passwordRequireNumber} onChange={setPasswordRequireNumber} />
          <ToggleRow id="pwSpecial" label="Require special character" checked={passwordRequireSpecial} onChange={setPasswordRequireSpecial} />
          <div className="space-y-2">
            <Label>Session timeout (minutes)</Label>
            <Input type="number" min={30} max={1440} value={sessionTimeoutMinutes} onChange={(e) => setSessionTimeoutMinutes(Number(e.target.value))} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save password policy
          </Button>
        </form>
      </SettingsModal>

      {/* 2FA */}
      <SettingsModal title="Two-Factor Authentication" open={active === "two-factor"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              await updateSecuritySettingsAction({ require2faForAdmins });
              setSettings((s) => ({ ...s, require2faForAdmins }));
              onSuccess(
                require2faForAdmins
                  ? "2FA requirement enabled for admins (enforce on next login rollout)"
                  : "2FA requirement disabled for admins"
              );
            });
          }}
        >
          <ToggleRow
            id="require2fa"
            label="Require 2FA for admin accounts"
            description="When enabled, admin users must set up authenticator app on next login."
            checked={require2faForAdmins}
            onChange={setRequire2faForAdmins}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save security setting
          </Button>
        </form>
      </SettingsModal>

      {/* Attendance rules */}
      <SettingsModal title="Attendance Rules" open={active === "attendance-rules"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateAdvancedSettingsAction({
                allowRemoteCheckIn,
                autoMarkAbsentAfterHours,
                maxLeaveDaysPerRequest,
                defaultAnnualLeaveDays,
                defaultSickLeaveDays,
                auditLogRetentionDays,
                webhookUrl,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({ ...s, allowRemoteCheckIn, autoMarkAbsentAfterHours }));
              onSuccess("Attendance rules saved");
            });
          }}
        >
          <ToggleRow id="remote" label="Allow remote check-in" checked={allowRemoteCheckIn} onChange={setAllowRemoteCheckIn} />
          <div className="space-y-2">
            <Label>Auto-mark absent after (hours with no check-in)</Label>
            <Input type="number" min={1} max={12} value={autoMarkAbsentAfterHours} onChange={(e) => setAutoMarkAbsentAfterHours(Number(e.target.value))} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save attendance rules
          </Button>
        </form>
      </SettingsModal>

      {/* Leave defaults */}
      <SettingsModal title="Leave Defaults" open={active === "leave-defaults"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateAdvancedSettingsAction({
                allowRemoteCheckIn,
                autoMarkAbsentAfterHours,
                maxLeaveDaysPerRequest,
                defaultAnnualLeaveDays,
                defaultSickLeaveDays,
                auditLogRetentionDays,
                webhookUrl,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({
                ...s,
                maxLeaveDaysPerRequest,
                defaultAnnualLeaveDays,
                defaultSickLeaveDays,
              }));
              onSuccess("Leave defaults saved — applies to newly created employees");
            });
          }}
        >
          <div className="space-y-2">
            <Label>Max days per leave request</Label>
            <Input type="number" min={1} max={365} value={maxLeaveDaysPerRequest} onChange={(e) => setMaxLeaveDaysPerRequest(Number(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Default annual leave</Label>
              <Input type="number" min={0} max={365} value={defaultAnnualLeaveDays} onChange={(e) => setDefaultAnnualLeaveDays(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Default sick leave</Label>
              <Input type="number" min={0} max={365} value={defaultSickLeaveDays} onChange={(e) => setDefaultSickLeaveDays(Number(e.target.value))} />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save leave defaults
          </Button>
        </form>
      </SettingsModal>

      {/* Data compliance */}
      <SettingsModal title="Data & Compliance" open={active === "data-compliance"} onClose={closeModal} wide>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Audit log retention (days)</Label>
            <Input type="number" min={7} max={3650} value={auditLogRetentionDays} onChange={(e) => setAuditLogRetentionDays(Number(e.target.value))} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await updateAdvancedSettingsAction({
                    allowRemoteCheckIn,
                    autoMarkAbsentAfterHours,
                    maxLeaveDaysPerRequest,
                    defaultAnnualLeaveDays,
                    defaultSickLeaveDays,
                    auditLogRetentionDays,
                    webhookUrl,
                  });
                  if (result.error) {
                    setError(result.error);
                    return;
                  }
                  setSettings((s) => ({ ...s, auditLogRetentionDays }));
                  onSuccess("Retention policy saved");
                })
              }
            >
              Save retention policy
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => {
                if (!confirm(`Delete audit logs older than ${auditLogRetentionDays} days?`)) return;
                startTransition(async () => {
                  const result = await purgeOldAuditLogsAction();
                  onSuccess(`Purged ${result.count ?? 0} audit log records`);
                });
              }}
            >
              <Trash2 className="mr-2 size-4" />
              Purge old logs
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await exportSettingsAction();
                  const blob = new Blob([result.json], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = result.filename;
                  a.click();
                  URL.revokeObjectURL(url);
                  setFeedback("Settings exported");
                })
              }
            >
              <Download className="mr-2 size-4" />
              Export JSON
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </SettingsModal>

      {/* Webhooks */}
      <SettingsModal title="Webhooks" open={active === "integrations"} onClose={closeModal}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await updateAdvancedSettingsAction({
                allowRemoteCheckIn,
                autoMarkAbsentAfterHours,
                maxLeaveDaysPerRequest,
                defaultAnnualLeaveDays,
                defaultSickLeaveDays,
                auditLogRetentionDays,
                webhookUrl,
              });
              if (result.error) {
                setError(result.error);
                return;
              }
              setSettings((s) => ({ ...s, webhookUrl: webhookUrl || null }));
              onSuccess("Webhook URL saved");
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="webhookUrl">Webhook endpoint URL</Label>
            <Input id="webhookUrl" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://api.example.com/hrms/events" />
            <p className="text-xs text-muted-foreground">
              POST events for leave requests, check-ins, and settings changes (integration hook for external systems).
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            Save webhook
          </Button>
        </form>
      </SettingsModal>
    </div>
  );
}
