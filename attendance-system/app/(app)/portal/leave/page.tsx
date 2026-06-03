import { PortalLeaveClient } from "@/components/PortalLeaveClient";
import { getCurrentUser, getEmployeeLeaveHistory } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PortalLeavePage() {
  const [leaves, user] = await Promise.all([getEmployeeLeaveHistory(), getCurrentUser()]);

  return (
    <PortalLeaveClient
      leaves={leaves}
      userAvatar={user?.photo ?? ""}
      userName={user?.name ?? "U"}
    />
  );
}
