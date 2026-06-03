"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  CalendarOff,
  LayoutDashboard,
  LogOut,
  Settings,
  UserCircle,
  Users,
} from "lucide-react";
import type { SystemRole } from "@prisma/client";
import { getNavForRole } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const iconMap = {
  dashboard: LayoutDashboard,
  group: Users,
  event_available: CalendarCheck,
  event_busy: CalendarOff,
  insights: BarChart3,
  settings: Settings,
} as const;

type SidebarProps = {
  systemRole: SystemRole;
  userName: string;
  isSuperAdmin?: boolean;
};

export function Sidebar({ systemRole, userName, isSuperAdmin = false }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = getNavForRole(systemRole);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Briefcase className="size-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-sidebar-foreground">
              WorkForce
            </h1>
            <p className="text-xs capitalize text-muted-foreground">
              {isSuperAdmin ? "Super Admin" : systemRole.toLowerCase()} · {userName.split(" ")[0]}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = iconMap[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className={cn("size-4 shrink-0", active && "text-primary")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 px-3 pb-6">
        <Separator />
        {systemRole !== "EMPLOYEE" && !isSuperAdmin && (
          <Button variant="outline" className="w-full justify-start gap-2" asChild>
            <Link href="/portal">
              <UserCircle className="size-4" />
              Employee Portal
            </Link>
          </Button>
        )}
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground"
          onClick={logout}
        >
          <LogOut className="size-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
