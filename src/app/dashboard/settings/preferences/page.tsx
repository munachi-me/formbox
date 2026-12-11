import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { PageHeader } from "@/components/ui";
import { PreferencesSettings } from "@/components/settings/PreferencesSettings";

export const metadata = { title: "Preferences" };

function supportedTimeZones() {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney"];
  }
}

export default async function PreferencesSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const preferences = await getUserPreferences(user.id);
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account settings"
        title="Preferences"
        description="Make FormBox feel right for your timezone and the way you work."
      />
      <PreferencesSettings initial={preferences} timezones={supportedTimeZones()} />
    </div>
  );
}
