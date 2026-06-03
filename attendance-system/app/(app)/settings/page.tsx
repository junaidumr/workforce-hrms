import { Header } from "@/components/Header";
import { SettingsPanel } from "@/components/SettingsPanel";
import { getCurrentUser } from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { getHolidays, getSystemSettings, serializeHolidays, serializeSettings } from "@/lib/settings";
import { SystemRole } from "@prisma/client";

export default async function SettingsPage() {
  await requireRole([SystemRole.ADMIN]);
  const [currentUser, settings, holidays] = await Promise.all([
    getCurrentUser(),
    getSystemSettings(),
    getHolidays(),
  ]);

  return (
    <>
      <Header
        title="Settings"
        description="Manage your WorkForce HRMS preferences"
        searchPlaceholder="Search settings..."
        userAvatar={currentUser?.photo}
        userName={currentUser?.name}
      />
      <main className="flex-1 p-6">
        <SettingsPanel
          settings={serializeSettings(settings)}
          holidays={serializeHolidays(holidays)}
        />
      </main>
    </>
  );
}
