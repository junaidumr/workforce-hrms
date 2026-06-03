import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { getSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        systemRole={session.systemRole}
        userName={session.name}
        isSuperAdmin={session.isSuperAdmin}
      />
      <div className="ml-0 flex min-h-screen flex-col md:ml-64">{children}</div>
    </div>
  );
}
