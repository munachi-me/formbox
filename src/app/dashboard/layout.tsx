import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { DashboardShell } from "@/components/DashboardShell";
import { ThemeSync } from "@/components/ThemeSync";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const preferences = await getUserPreferences(user.id);
  const avatarUrl = user.avatarKey ? `/api/account/avatar?v=${user.avatarUpdatedAt?.getTime() ?? 0}` : null;
  return (
    <>
      <ThemeSync theme={preferences.theme} />
      <DashboardShell user={{ name: user.name, email: user.email, avatarUrl }}>{children}</DashboardShell>
    </>
  );
}
