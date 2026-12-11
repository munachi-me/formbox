import { redirect } from "next/navigation";
import { getSessionAccess, listUserSessions } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { PageHeader } from "@/components/ui";
import {
  DeleteAccountSettings,
  PasswordSettings,
  SessionSettings,
} from "@/components/settings/SecuritySettings";

export const metadata = { title: "Security" };

export default async function SecuritySettingsPage() {
  const access = await getSessionAccess();
  if (!access) redirect("/login");
  const [sessions, preferences] = await Promise.all([
    listUserSessions(access.user.id),
    getUserPreferences(access.user.id),
  ]);
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account settings"
        title="Security"
        description="Protect your account with a strong password and control where you are signed in."
      />
      <PasswordSettings />
      <SessionSettings
        sessions={sessions}
        currentSessionId={access.sessionId}
        timeZone={preferences.timezone}
        dateFormat={preferences.dateFormat}
      />
      <DeleteAccountSettings />
    </div>
  );
}
