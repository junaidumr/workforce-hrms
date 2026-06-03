import { Header } from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCurrentUser, getPortalData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PortalAttendancePage() {
  const [data, user] = await Promise.all([getPortalData(), getCurrentUser()]);

  return (
    <>
      <Header
        title="My Attendance"
        description="Personal attendance history"
        userAvatar={user?.photo ?? ""}
        userName={user?.name ?? "U"}
      />
      <main className="flex-1 p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>This Month — {data?.monthLabel}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Check In</TableHead>
                  <TableHead>Check Out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.attendance.history.map((row) => (
                  <TableRow key={row.date}>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>{row.checkIn ?? "—"}</TableCell>
                    <TableCell>{row.checkOut ?? "—"}</TableCell>
                    <TableCell>{row.hours}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
