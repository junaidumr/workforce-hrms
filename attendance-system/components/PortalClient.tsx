"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { Icon } from "@/components/Icon";
import { checkInAction, checkOutAction } from "@/lib/actions";
import Link from "next/link";

type PortalClientProps = {
  userName: string;
  userAvatar: string;
  monthLabel: string;
  calendarMonth: string;
  calendarYear: number;
  calendarMonthIndex: number;
  todayDay: number;
  attendance: {
    presentDays: number;
    lateEntries: number;
    avgRate: number;
  };
  leaveBalances: {
    type: string;
    used: number;
    remaining?: number;
    total: number;
    pct: number;
  }[];
  performanceScore: number;
  isCheckedIn: boolean;
  checkInTime: string | null;
  userNameFull?: string;
};

function buildCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

export function PortalClient({
  userName,
  userAvatar,
  monthLabel,
  calendarMonth,
  calendarYear,
  calendarMonthIndex,
  todayDay,
  attendance,
  leaveBalances,
  performanceScore,
  isCheckedIn: initialCheckedIn,
  checkInTime: initialCheckInTime,
  userNameFull,
}: PortalClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [isCheckedIn, setIsCheckedIn] = useState(initialCheckedIn);
  const [checkInTime, setCheckInTime] = useState(initialCheckInTime);

  const calendarDays = buildCalendarDays(calendarYear, calendarMonthIndex);
  const currentTime = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  function handleAttendance() {
    startTransition(async () => {
      const result = isCheckedIn ? await checkOutAction() : await checkInAction();
      if (!("error" in result)) {
        setIsCheckedIn(!isCheckedIn);
        if (!isCheckedIn && "record" in result) {
          setCheckInTime(result.record.checkIn);
        }
        router.refresh();
      }
    });
  }

  return (
    <>
      <Header searchPlaceholder="Search anything..." userAvatar={userAvatar} userName={userNameFull ?? userName} />
      <main className="mx-auto max-w-[1440px] space-y-6 p-10">
        <section className="relative flex min-h-[200px] items-center overflow-hidden rounded-[32px] bg-primary p-10 text-white">
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-primary via-primary/95 to-transparent" />
          <img
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-overlay"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCEM-NdFcS4H3LSfpgnGWpuXE67sfEo-1dKr8hBvKgd5ErnAKEgA-Sqx36iub9HzB1OvlCIQtnGWHG7hNIDsH-0kk9RBdoevRTx_rOaZg_b_jzJyfi_03TdMGh56BDdsZWIiLjxYXYsLgd1YPxhvGT-h0HpBN-TDu7BWFpvM-7KD0DUF6F0mHHxUC2BN-CRM2w3SadhORvIlik33PnhzGLygQ2MXGpAkl9Vq-tSBRJ6NOjln3_93VYpja0Q8oSFO3mKYicvaUBQBgE"
          />
          <div className="relative z-20 flex w-full flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <h2 className="mb-2 text-3xl font-bold tracking-tight">
                Welcome back, {userName}!
              </h2>
              <p className="text-white/70">
                {isCheckedIn && checkInTime ? (
                  <>
                    Checked in at <span className="font-bold text-white">{checkInTime}</span>
                  </>
                ) : (
                  <>
                    You have <span className="font-bold text-white">3 tasks</span> that need your
                    attention today.
                  </>
                )}
              </p>
            </div>
            <div className="glass-card flex items-center gap-8 rounded-[24px] p-6">
              <div className="text-left">
                <span className="mb-1 block text-[10px] uppercase tracking-widest opacity-60">
                  Current Time
                </span>
                <span className="block text-2xl font-bold">{currentTime}</span>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <button
                type="button"
                disabled={pending}
                onClick={handleAttendance}
                className="flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 font-bold text-primary shadow-lg transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-70"
              >
                <Icon name="timer" className="!text-xl" />
                {pending ? "Processing..." : isCheckedIn ? "Check-Out" : "Check-In"}
              </button>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-12 gap-6">
          <div className="glass-card col-span-12 rounded-[24px] p-6 md:col-span-4">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3 className="font-bold text-on-surface">Attendance</h3>
                <p className="text-xs text-on-surface-variant/60">Overview for this month</p>
              </div>
              <span className="rounded bg-surface-container px-2 py-1 text-[10px] uppercase">
                {monthLabel}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-container-low p-4">
                <span className="block text-2xl font-bold text-primary">
                  {attendance.presentDays}
                </span>
                <span className="text-[11px] uppercase text-on-surface-variant">Present Days</span>
              </div>
              <div className="rounded-2xl bg-error-container/20 p-4">
                <span className="block text-2xl font-bold text-error">
                  {attendance.lateEntries}
                </span>
                <span className="text-[11px] uppercase text-on-surface-variant">Late Entries</span>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-on-surface-variant">
              <div className="h-1.5 w-1.5 rounded-full bg-secondary" />
              <span className="font-medium">{attendance.avgRate}% avg. attendance rate</span>
            </div>
          </div>

          <div className="glass-card col-span-12 rounded-[24px] p-6 md:col-span-5">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3 className="font-bold text-on-surface">Leave Balance</h3>
                <p className="text-xs text-on-surface-variant/60">Remaining allocation</p>
              </div>
              <button className="text-xs font-bold text-primary hover:underline">
                View Policy
              </button>
            </div>
            <div className="space-y-6">
              {leaveBalances.map((balance, i) => (
                <div key={balance.type}>
                  <div className="mb-2 flex items-end justify-between">
                    <span className="text-sm font-medium">{balance.type}</span>
                    <span
                      className={`text-sm font-bold ${i === 0 ? "text-primary" : "text-tertiary"}`}
                    >
                      {balance.remaining ?? balance.total - balance.used} / {balance.total}{" "}
                      <span className="font-normal text-on-surface-variant/60">days</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className={`h-full rounded-full ${i === 0 ? "bg-primary" : "bg-tertiary"}`}
                      style={{ width: `${balance.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card col-span-12 flex flex-col items-center justify-center rounded-[24px] p-6 text-center md:col-span-3">
            <h3 className="mb-6 font-bold text-on-surface">Performance</h3>
            <div className="relative h-28 w-28">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                <path
                  className="stroke-surface-container-high text-surface-container-high"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  strokeWidth="2.5"
                />
                <path
                  className="stroke-primary text-primary"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  strokeDasharray={`${performanceScore}, 100`}
                  strokeLinecap="round"
                  strokeWidth="2.5"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-primary">{performanceScore}</span>
                <span className="text-[10px] uppercase text-on-surface-variant/60">Percentile</span>
              </div>
            </div>
            <p className="mt-6 text-sm font-medium text-secondary">Top 5% performer</p>
          </div>

          <div className="glass-card col-span-12 rounded-[24px] p-6 md:col-span-8">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-on-surface">Team Calendar</h3>
                <p className="text-xs text-on-surface-variant/60">{calendarMonth}</p>
              </div>
              <div className="flex gap-1">
                <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container">
                  <Icon name="chevron_left" className="!text-lg" />
                </button>
                <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container">
                  <Icon name="chevron_right" className="!text-lg" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-outline-variant/10 bg-outline-variant/10">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div
                  key={d}
                  className="bg-surface-container-low py-3 text-center text-[11px] font-bold uppercase tracking-tighter text-on-surface-variant/60"
                >
                  {d}
                </div>
              ))}
              {calendarDays.map((day, i) => (
                <div
                  key={i}
                  className={`min-h-[48px] bg-surface p-2 text-sm ${
                    day === todayDay ? "bg-primary/5 font-bold text-primary" : ""
                  } ${!day ? "bg-surface-container-low/50" : ""}`}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card col-span-12 rounded-[24px] p-6 md:col-span-4">
            <h3 className="mb-6 font-bold text-on-surface">Quick Actions</h3>
            <div className="space-y-3">
              {[
                { icon: "event_busy", label: "Request Leave", href: "/leave" },
                { icon: "schedule", label: "View Schedule", href: "/attendance" },
                { icon: "receipt_long", label: "Download Payslip", href: "#" },
              ].map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex items-center gap-3 rounded-xl border border-outline-variant/20 p-4 transition-all hover:border-primary/20 hover:bg-primary/5"
                >
                  <Icon name={action.icon} className="text-primary" />
                  <span className="font-medium">{action.label}</span>
                  <Icon name="arrow_forward" className="ml-auto text-sm text-on-surface-variant" />
                </Link>
              ))}
            </div>
            <Link
              href="/dashboard"
              className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-primary hover:underline"
            >
              <Icon name="arrow_back" className="!text-lg" />
              Back to Admin Dashboard
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
