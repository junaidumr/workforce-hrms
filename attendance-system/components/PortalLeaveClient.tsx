"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { applyLeaveAction } from "@/lib/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type LeaveRow = {
  id: string;
  type: string;
  reason: string | null;
  status: string;
  days: number;
  startDate: string;
  endDate: string;
  createdAt: string;
};

export function PortalLeaveClient({
  leaves,
  userAvatar,
  userName,
}: {
  leaves: LeaveRow[];
  userAvatar: string;
  userName: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState("Vacation");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const formData = new FormData(e.currentTarget);
    formData.set("type", type);
    startTransition(async () => {
      const result = await applyLeaveAction(formData);
      if (result.error) setError(result.error);
      else {
        setSuccess("Leave request submitted. Your manager will review it.");
        (e.target as HTMLFormElement).reset();
        router.refresh();
      }
    });
  }

  return (
    <>
      <Header title="My Leave" description="Apply and track leave requests" userAvatar={userAvatar} userName={userName} />
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>Apply for Leave</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Leave Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Vacation">Vacation</SelectItem>
                    <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                    <SelectItem value="Personal">Personal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input id="startDate" name="startDate" type="date" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <Input id="endDate" name="endDate" type="date" required />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="reason">Reason</Label>
                <Input id="reason" name="reason" placeholder="Brief reason..." required />
              </div>
              {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
              {success && <p className="text-sm text-chart-1 sm:col-span-2">{success}</p>}
              <Button type="submit" disabled={pending} className="sm:col-span-2 sm:w-fit">
                {pending ? "Submitting..." : "Submit Request"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Leave History</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                      No leave requests yet.
                    </TableCell>
                  </TableRow>
                ) : (
                leaves.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>{l.type}</TableCell>
                    <TableCell>{l.startDate} → {l.endDate}</TableCell>
                    <TableCell>{l.days}</TableCell>
                    <TableCell>
                      <Badge variant={l.status === "APPROVED" ? "secondary" : l.status === "REJECTED" ? "destructive" : "outline"}>
                        {l.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
