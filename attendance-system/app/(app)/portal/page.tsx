import { PortalClient } from "@/components/PortalClient";
import { getPortalData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const data = await getPortalData();

  if (!data) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-muted-foreground">
          No employee data found. Run <code className="rounded bg-muted px-1">npm run db:seed</code>{" "}
          to populate the database.
        </p>
      </main>
    );
  }

  return (
    <PortalClient
      userName={data.user.firstName}
      userAvatar={data.user.photo}
      monthLabel={data.monthLabel}
      calendarMonth={data.calendarMonth}
      calendarYear={data.calendarYear}
      calendarMonthIndex={data.calendarMonthIndex}
      todayDay={data.todayDay}
      attendance={data.attendance}
      leaveBalances={data.leaveBalances}
      performanceScore={data.performanceScore}
      isCheckedIn={data.isCheckedIn}
      checkInTime={data.checkInTime}
      userNameFull={data.user.name}
    />
  );
}
