import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { PageHeader } from "@/components/ui";
import { NotificationSettings } from "@/components/settings/NotificationSettings";

export const metadata = { title: "Notifications" };

export default async function NotificationSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const preferences = await getUserPreferences(user.id);
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account settings"
        title="Notifications"
        description="Choose which account activity appears in your notification bell."
      />
      <NotificationSettings
        initial={{
          notifyResponses: preferences.notifyResponses,
          notifyUsage: preferences.notifyUsage,
          notifySecurity: preferences.notifySecurity,
        }}
      />
    </div>
  );
}
