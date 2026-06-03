"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { reviewLeaveAction } from "@/lib/actions";
import { Button } from "@/components/ui/button";

export function LeaveActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);

  function handle(approved: boolean) {
    setLoading(approved ? "approve" : "reject");
    startTransition(async () => {
      await reviewLeaveAction(requestId, approved);
      setLoading(null);
      router.refresh();
    });
  }

  return (
    <div className="flex justify-end gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        disabled={pending}
        onClick={() => handle(false)}
      >
        {loading === "reject" ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <X className="size-4 text-destructive" />
        )}
      </Button>
      <Button size="sm" className="gap-1" disabled={pending} onClick={() => handle(true)}>
        {loading === "approve" ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Check className="size-4" />
        )}
        Approve
      </Button>
    </div>
  );
}
