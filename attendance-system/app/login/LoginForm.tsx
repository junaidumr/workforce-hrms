"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, Crown, Loader2, User, Users } from "lucide-react";
import type { LoginPortal } from "@/lib/auth";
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
import { cn } from "@/lib/utils";

const LOGIN_OPTIONS: {
  id: LoginPortal;
  label: string;
  description: string;
  icon: typeof Crown;
  demoEmail: string;
  demoPassword: string;
}[] = [
  {
    id: "super_admin",
    label: "Super Admin",
    description: "Full system control",
    icon: Crown,
    demoEmail: "superadmin@workforce.io",
    demoPassword: "SuperAdmin@123",
  },
  {
    id: "manager",
    label: "Manager",
    description: "Manage your team",
    icon: Users,
    demoEmail: "m.thorne@workforce.io",
    demoPassword: "Manager@123",
  },
  {
    id: "employee",
    label: "Employee",
    description: "Attendance & leave portal",
    icon: User,
    demoEmail: "a.rivera@workforce.io",
    demoPassword: "Employee@123",
  },
];

export default function LoginForm() {
  const searchParams = useSearchParams();
  const [loginPortal, setLoginPortal] = useState<LoginPortal>("super_admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selected = LOGIN_OPTIONS.find((o) => o.id === loginPortal)!;

  function selectPortal(portal: LoginPortal) {
    setLoginPortal(portal);
    setError("");
    const option = LOGIN_OPTIONS.find((o) => o.id === portal)!;
    setEmail(option.demoEmail);
    setPassword(option.demoPassword);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, loginPortal }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Login failed");
      return;
    }

    const from = searchParams.get("from");
    const dest =
      from && !from.startsWith("/login") ? from : data.redirect ?? "/dashboard";

    window.location.assign(dest);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-4">
      <Card className="w-full max-w-lg shadow-lg">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Briefcase className="size-7" />
          </div>
          <div>
            <CardTitle className="text-2xl">WorkForce HRMS</CardTitle>
            <CardDescription>Choose your role and sign in</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-2">
            {LOGIN_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = loginPortal === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => selectPortal(option.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all",
                    active
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  <Icon className={cn("size-5", active ? "text-primary" : "text-muted-foreground")} />
                  <span className="text-xs font-semibold">{option.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-center text-sm text-muted-foreground">{selected.description}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder={selected.demoEmail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                `Sign in as ${selected.label}`
              )}
            </Button>
          </form>

          <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Demo: {selected.label}</p>
            <p>{selected.demoEmail}</p>
            <p>Password: {selected.demoPassword}</p>
            <Button
              type="button"
              variant="link"
              className="mt-1 h-auto p-0 text-xs"
              onClick={() => selectPortal(loginPortal)}
            >
              Fill demo credentials
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
