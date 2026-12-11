import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { integrationsConfigured } from "@/lib/env";
import { PageHeader } from "@/components/ui";
import { ProfileForm, ProfileImageManager } from "@/components/settings/ProfileSettings";

export const metadata = { title: "Profile" };

export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const avatarUrl = user.avatarKey ? `/api/account/avatar?v=${user.avatarUpdatedAt?.getTime() ?? 0}` : null;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account settings"
        title="Profile"
        description="Update your name and choose how you appear across FormBox."
      />
      <ProfileImageManager initialAvatarUrl={avatarUrl} storageEnabled={integrationsConfigured().objectStorage} name={user.name} />
      <ProfileForm initialName={user.name} email={user.email} />
    </div>
  );
}
