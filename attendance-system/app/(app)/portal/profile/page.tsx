import { PortalProfileClient } from "@/components/PortalProfileClient";
import { getPortalProfileData } from "@/lib/queries";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PortalProfilePage() {
  const data = await getPortalProfileData();
  if (!data) redirect("/portal");

  return <PortalProfileClient data={data} />;
}
