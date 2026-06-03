"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SystemRole } from "@prisma/client";
import {
  ChevronDown,
  Eye,
  EyeOff,
  PlusCircle,
  RefreshCw,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { createUserAction } from "@/lib/actions";
import type { CreateUserDefaults } from "@/lib/settings";
import { generateCompliantPassword, scorePasswordStrength } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Department = { id: string; name: string };
type Manager = { id: string; name: string; departmentId: string };

type CreateUserDialogProps = {
  actorRole: SystemRole;
  departments: Department[];
  managers: Manager[];
  defaults: CreateUserDefaults;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
};

const EMPLOYMENT_TYPES = ["Full-Time", "Part-Time", "Contract", "Remote", "Intern"] as const;

function localTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const INITIAL = {
  departmentId: "",
  managerId: "",
  createRole: "EMPLOYEE" as "MANAGER" | "EMPLOYEE",
  employmentType: "Full-Time",
  joinedAt: localTodayString(),
  phone: "",
  address: "",
  location: "",
  photo: "",
  annualLeaveDays: "",
  sickLeaveDays: "",
  sendWelcome: true,
  password: "",
  advancedOpen: false,
};

export function CreateUserDialog({
  actorRole,
  departments,
  managers,
  defaults,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: CreateUserDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [form, setForm] = useState(INITIAL);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();

  const label = actorRole === "ADMIN" ? "Create User" : "Add Employee";

  useEffect(() => {
    if (!open) {
      setForm(INITIAL);
      setError("");
      setSuccess("");
      setShowPassword(false);
    }
  }, [open]);

  useEffect(() => {
    if (form.managerId && form.departmentId) {
      const mgr = managers.find((m) => m.id === form.managerId);
      if (mgr && mgr.departmentId !== form.departmentId) {
        setForm((f) => ({ ...f, managerId: "" }));
      }
    }
  }, [form.departmentId, form.managerId, managers]);

  const filteredManagers = useMemo(
    () =>
      form.departmentId
        ? managers.filter((m) => m.departmentId === form.departmentId)
        : managers,
    [managers, form.departmentId]
  );

  const passwordStrength = useMemo(
    () => scorePasswordStrength(form.password, defaults),
    [form.password, defaults]
  );

  function patch<K extends keyof typeof INITIAL>(key: K, value: (typeof INITIAL)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleGeneratePassword() {
    patch("password", generateCompliantPassword(defaults));
    setShowPassword(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const formData = new FormData(e.currentTarget);
    const targetRole = actorRole === "ADMIN" ? form.createRole : "EMPLOYEE";
    formData.set("systemRole", targetRole);
    formData.set("departmentId", form.departmentId);
    formData.set("password", form.password);
    formData.set("employmentType", form.employmentType);
    formData.set("joinedAt", form.joinedAt);
    formData.set("sendWelcome", form.sendWelcome ? "true" : "false");
    if (form.managerId) formData.set("managerId", form.managerId);
    if (form.annualLeaveDays) formData.set("annualLeaveDays", form.annualLeaveDays);
    if (form.sickLeaveDays) formData.set("sickLeaveDays", form.sickLeaveDays);

    startTransition(async () => {
      if (!form.departmentId) {
        setError("Please select a department");
        return;
      }
      if (passwordStrength.score < 100) {
        setError("Password does not meet the current policy");
        return;
      }
      const result = await createUserAction(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess(`${formData.get("name")} was created successfully`);
      setTimeout(() => {
        setOpen(false);
        router.refresh();
      }, 900);
    });
  }

  const showManagerField =
    actorRole === "ADMIN" && form.createRole === "EMPLOYEE";

  return (
    <>
      {!hideTrigger && (
        <Button onClick={() => setOpen(true)} className="gap-2">
          <PlusCircle className="size-4" />
          {label}
        </Button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border bg-background p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">{label}</h3>
                <p className="text-sm text-muted-foreground">
                  Add a team member with profile, access, and leave setup
                </p>
              </div>
              <BadgePreview role={actorRole === "ADMIN" ? form.createRole : "EMPLOYEE"} />
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <section className="space-y-4">
                <SectionTitle icon={UserPlus} title="Account" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input id="name" name="name" placeholder="Jane Smith" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Work Email *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="jane@company.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Job Title *</Label>
                    <Input
                      id="role"
                      name="role"
                      placeholder="Software Engineer"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Temporary Password *</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={handleGeneratePassword}
                    >
                      <Sparkles className="size-3.5" />
                      Generate secure
                    </Button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => patch("password", e.target.value)}
                      required
                      className="pr-20"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute right-1 top-1/2 -translate-y-1/2"
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                  {form.password && (
                    <div className="space-y-2 rounded-lg bg-muted/40 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Password strength</span>
                        <span
                          className={cn(
                            "font-medium",
                            passwordStrength.score === 100
                              ? "text-chart-1"
                              : passwordStrength.score >= 50
                                ? "text-chart-4"
                                : "text-destructive"
                          )}
                        >
                          {passwordStrength.score}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            passwordStrength.score === 100
                              ? "bg-chart-1"
                              : passwordStrength.score >= 50
                                ? "bg-chart-4"
                                : "bg-destructive"
                          )}
                          style={{ width: `${passwordStrength.score}%` }}
                        />
                      </div>
                      <ul className="grid gap-1 sm:grid-cols-2">
                        {passwordStrength.checks.map((c) => (
                          <li
                            key={c.label}
                            className={cn(
                              "text-xs",
                              c.passed ? "text-chart-1" : "text-muted-foreground"
                            )}
                          >
                            {c.passed ? "✓" : "○"} {c.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>

              <section className="space-y-4">
                <SectionTitle icon={RefreshCw} title="Role & Team" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {actorRole === "ADMIN" && (
                    <div className="space-y-2">
                      <Label>System Role *</Label>
                      <Select
                        value={form.createRole}
                        onValueChange={(v) =>
                          patch("createRole", v as "MANAGER" | "EMPLOYEE")
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MANAGER">Manager</SelectItem>
                          <SelectItem value="EMPLOYEE">Employee</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Department *</Label>
                    <Select
                      value={form.departmentId}
                      onValueChange={(v) => patch("departmentId", v)}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {showManagerField && (
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Assign Manager</Label>
                      <Select
                        value={form.managerId}
                        onValueChange={(v) => patch("managerId", v)}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              filteredManagers.length
                                ? "Select manager"
                                : "No managers in this department"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredManagers.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.departmentId && filteredManagers.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          No managers in this department yet — employee can be assigned later.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Employment Type</Label>
                    <Select
                      value={form.employmentType}
                      onValueChange={(v) => patch("employmentType", v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="joinedAt">Start Date</Label>
                    <Input
                      id="joinedAt"
                      name="joinedAt"
                      type="date"
                      value={form.joinedAt}
                      onChange={(e) => patch("joinedAt", e.target.value)}
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-lg border">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                  onClick={() => patch("advancedOpen", !form.advancedOpen)}
                >
                  <div>
                    <p className="text-sm font-medium">Advanced options</p>
                    <p className="text-xs text-muted-foreground">
                      Contact info, location, photo, leave balances, welcome email
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform",
                      form.advancedOpen && "rotate-180"
                    )}
                  />
                </button>
                {form.advancedOpen && (
                  <div className="space-y-4 border-t px-4 pb-4 pt-3">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          name="phone"
                          value={form.phone}
                          onChange={(e) => patch("phone", e.target.value)}
                          placeholder="+92 300 1234567"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Work Location</Label>
                        <Input
                          id="location"
                          name="location"
                          value={form.location}
                          onChange={(e) => patch("location", e.target.value)}
                          placeholder="Karachi Office / Remote"
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="address">Address</Label>
                        <Input
                          id="address"
                          name="address"
                          value={form.address}
                          onChange={(e) => patch("address", e.target.value)}
                          placeholder="Street, city, country"
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="photo">Profile Photo URL</Label>
                        <Input
                          id="photo"
                          name="photo"
                          value={form.photo}
                          onChange={(e) => patch("photo", e.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                    </div>

                    {form.createRole === "EMPLOYEE" && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="annualLeaveDays">
                            Annual leave days
                            <span className="ml-1 text-xs text-muted-foreground">
                              (default {defaults.defaultAnnualLeaveDays})
                            </span>
                          </Label>
                          <Input
                            id="annualLeaveDays"
                            name="annualLeaveDays"
                            type="number"
                            min={0}
                            max={365}
                            placeholder={String(defaults.defaultAnnualLeaveDays)}
                            value={form.annualLeaveDays}
                            onChange={(e) => patch("annualLeaveDays", e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="sickLeaveDays">
                            Sick leave days
                            <span className="ml-1 text-xs text-muted-foreground">
                              (default {defaults.defaultSickLeaveDays})
                            </span>
                          </Label>
                          <Input
                            id="sickLeaveDays"
                            name="sickLeaveDays"
                            type="number"
                            min={0}
                            max={365}
                            placeholder={String(defaults.defaultSickLeaveDays)}
                            value={form.sickLeaveDays}
                            onChange={(e) => patch("sickLeaveDays", e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-muted/40 p-3">
                      <input
                        type="checkbox"
                        checked={form.sendWelcome}
                        onChange={(e) => patch("sendWelcome", e.target.checked)}
                        className="mt-0.5 size-4 rounded border-input"
                      />
                      <div>
                        <p className="text-sm font-medium">Send welcome notification</p>
                        <p className="text-xs text-muted-foreground">
                          In-app notification with login instructions for the new employee
                        </p>
                      </div>
                    </label>
                  </div>
                )}
              </section>

              {error && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
              {success && (
                <p className="rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
                  {success}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 gap-2" disabled={pending}>
                  {pending ? "Creating..." : "Create User"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 text-muted-foreground" />
      <h4 className="text-sm font-semibold">{title}</h4>
    </div>
  );
}

function BadgePreview({ role }: { role: string }) {
  return (
    <span className="rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium capitalize text-muted-foreground">
      {role.toLowerCase()} account
    </span>
  );
}
