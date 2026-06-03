"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SystemRole } from "@prisma/client";
import { Megaphone, TrendingUp, UserPlus } from "lucide-react";
import Link from "next/link";
import { broadcastMessageAction, generateReportAction } from "@/lib/actions";
import { CreateUserDialog } from "@/components/CreateUserDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { CreateUserDefaults } from "@/lib/settings";

type DashboardManagementActionsProps = {
  actorRole: SystemRole;
  departments: { id: string; name: string }[];
  managers: { id: string; name: string; departmentId: string }[];
  createUserDefaults: CreateUserDefaults;
};

export function DashboardManagementActions({
  actorRole,
  departments,
  managers,
  createUserDefaults,
}: DashboardManagementActionsProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, startTransition] = useTransition();

  function handleBroadcast(e: React.FormEvent) {
    e.preventDefault();
    setFeedback("");
    startTransition(async () => {
      const result = await broadcastMessageAction(broadcastTitle, broadcastMessage);
      if (result.error) {
        setFeedback(result.error);
        return;
      }
      setBroadcastOpen(false);
      setBroadcastTitle("");
      setBroadcastMessage("");
      setFeedback(`Message sent to ${result.count} employees`);
      router.refresh();
    });
  }

  function handleReport() {
    startTransition(async () => {
      try {
        const result = await generateReportAction();
        const blob = new Blob([result.csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.filename;
        a.click();
        URL.revokeObjectURL(url);
        setFeedback("Report downloaded");
      } catch {
        setFeedback("Failed to generate report");
      }
    });
  }

  const actions = [
    {
      icon: UserPlus,
      title: "Add Employee",
      description: actorRole === "ADMIN" ? "Create manager or employee" : "Onboard team member",
      onClick: () => setCreateOpen(true),
    },
    {
      icon: Megaphone,
      title: "Broadcast Message",
      description: "Notify organization",
      onClick: () => setBroadcastOpen(true),
    },
    {
      icon: TrendingUp,
      title: "Generate Report",
      description: "Download attendance CSV",
      onClick: handleReport,
    },
  ];

  return (
    <>
      <div className="space-y-2">
        {actions.map((action) => (
          <Button
            key={action.title}
            type="button"
            variant="outline"
            className="h-auto w-full justify-start gap-3 px-3 py-3"
            disabled={pending && action.title === "Generate Report"}
            onClick={action.onClick}
          >
            <div className="rounded-md bg-muted p-2">
              <action.icon className="size-4 text-muted-foreground" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium">{action.title}</p>
              <p className="text-xs text-muted-foreground">{action.description}</p>
            </div>
          </Button>
        ))}
        {feedback && <p className="text-xs text-muted-foreground">{feedback}</p>}
        <Button variant="link" className="h-auto p-0 text-xs" asChild>
          <Link href="/analytics">View full analytics →</Link>
        </Button>
      </div>

      <CreateUserDialog
        actorRole={actorRole}
        departments={departments}
        managers={managers}
        defaults={createUserDefaults}
        open={createOpen}
        onOpenChange={setCreateOpen}
        hideTrigger
      />

      {broadcastOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Broadcast Message</h3>
            <form onSubmit={handleBroadcast} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="Company announcement"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <textarea
                  id="message"
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Write your message..."
                  rows={4}
                  required
                  className={cn(
                    "flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs",
                    "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  )}
                />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setBroadcastOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={pending}>
                  {pending ? "Sending..." : "Send"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
