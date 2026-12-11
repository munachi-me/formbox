import { getCurrentUser } from "@/lib/auth";
import { UsagePanel } from "@/components/UsagePanel";
import { SettingsClient } from "@/components/SettingsClient";
import { PageHeader } from "@/components/ui";

export default async function SettingsPage() {
  const user = (await getCurrentUser())!;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace / Settings"
        title="Settings"
        description="Manage your profile, password, and plan usage."
      />
      <UsagePanel userId={user.id} />
      <SettingsClient user={{ name: user.name, email: user.email }} />
    </div>
  );
}

export const metadata = { title: "Settings" };
