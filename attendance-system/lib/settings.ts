import type { Holiday, SystemSettings } from "@prisma/client";
import { prisma } from "@/lib/db";

export type SettingsSnapshot = SystemSettings;
export type HolidaySnapshot = Pick<Holiday, "id" | "name" | "date" | "isRecurring">;

export async function getSystemSettings(): Promise<SettingsSnapshot> {
  return prisma.systemSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });
}

export async function getHolidays(): Promise<HolidaySnapshot[]> {
  return prisma.holiday.findMany({
    orderBy: { date: "asc" },
    select: { id: true, name: true, date: true, isRecurring: true },
  });
}

export function serializeSettings(settings: SettingsSnapshot) {
  return {
    ...settings,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export function serializeHolidays(holidays: HolidaySnapshot[]) {
  return holidays.map((h) => ({
    ...h,
    date: h.date.toISOString().split("T")[0],
  }));
}

export function validatePasswordAgainstPolicy(
  password: string,
  settings: Pick<
    SettingsSnapshot,
    | "passwordMinLength"
    | "passwordRequireUppercase"
    | "passwordRequireNumber"
    | "passwordRequireSpecial"
  >
): string | null {
  if (password.length < settings.passwordMinLength) {
    return `Password must be at least ${settings.passwordMinLength} characters`;
  }
  if (settings.passwordRequireUppercase && !/[A-Z]/.test(password)) {
    return "Password must include an uppercase letter";
  }
  if (settings.passwordRequireNumber && !/[0-9]/.test(password)) {
    return "Password must include a number";
  }
  if (settings.passwordRequireSpecial && !/[^A-Za-z0-9]/.test(password)) {
    return "Password must include a special character";
  }
  return null;
}

export function isCheckInLate(
  checkInTime: Date,
  settings: Pick<
    SettingsSnapshot,
    "workStartHour" | "workStartMinute" | "lateGraceMinutes"
  >
): boolean {
  const threshold = new Date(checkInTime);
  threshold.setHours(settings.workStartHour, settings.workStartMinute, 0, 0);
  threshold.setMinutes(threshold.getMinutes() + settings.lateGraceMinutes);
  return checkInTime > threshold;
}

export type PasswordPolicySummary = {
  minLength: number;
  requireUppercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
};

export type CreateUserDefaults = PasswordPolicySummary & {
  defaultAnnualLeaveDays: number;
  defaultSickLeaveDays: number;
};

export function getCreateUserDefaults(settings: SettingsSnapshot): CreateUserDefaults {
  return {
    minLength: settings.passwordMinLength,
    requireUppercase: settings.passwordRequireUppercase,
    requireNumber: settings.passwordRequireNumber,
    requireSpecial: settings.passwordRequireSpecial,
    defaultAnnualLeaveDays: settings.defaultAnnualLeaveDays,
    defaultSickLeaveDays: settings.defaultSickLeaveDays,
  };
}

export function scorePasswordStrength(
  password: string,
  policy: PasswordPolicySummary
): { score: number; checks: { label: string; passed: boolean }[] } {
  const checks = [
    { label: `At least ${policy.minLength} characters`, passed: password.length >= policy.minLength },
    ...(policy.requireUppercase
      ? [{ label: "Uppercase letter", passed: /[A-Z]/.test(password) }]
      : []),
    ...(policy.requireNumber ? [{ label: "Number", passed: /[0-9]/.test(password) }] : []),
    ...(policy.requireSpecial
      ? [{ label: "Special character", passed: /[^A-Za-z0-9]/.test(password) }]
      : []),
  ];
  const score = checks.length
    ? Math.round((checks.filter((c) => c.passed).length / checks.length) * 100)
    : 0;
  return { score, checks };
}

export function generateCompliantPassword(policy: PasswordPolicySummary): string {
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const digits = "0123456789";
  const special = "!@#$%&*";

  const required: string[] = [];
  if (policy.requireUppercase) required.push(upper[Math.floor(Math.random() * upper.length)]);
  if (policy.requireNumber) required.push(digits[Math.floor(Math.random() * digits.length)]);
  if (policy.requireSpecial) required.push(special[Math.floor(Math.random() * special.length)]);

  const pool = lower + upper + digits + special;
  while (required.length < policy.minLength) {
    required.push(pool[Math.floor(Math.random() * pool.length)]);
  }

  for (let i = required.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [required[i], required[j]] = [required[j], required[i]];
  }

  return required.join("");
}
