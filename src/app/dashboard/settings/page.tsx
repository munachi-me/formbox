import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  CreditCard,
  KeyRound,
  Palette,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getUserPreferences } from "@/lib/preferences";
import { usageFor } from "@/lib/usage";
import { formatDate } from "@/lib/utils";
import { Avatar, Badge, ButtonLink, PageHeader } from "@/components/ui";

const SECTIONS = [
  {
    href: "/dashboard/settings/profile",
    icon: UserRound,
    title: "Profile",
    description: "Name, email, and your profile picture.",
  },
  {
    href: "/dashboard/settings/security",
    icon: KeyRound,
    title: "Security",
    description: "Password, active sessions, and account deletion.",
  },
  {
    href: "/dashboard/settings/preferences",
    icon: Palette,
    title: "Preferences",
    description: "Theme, timezone, date format, and forms defaults.",
  },
  {
    href: "/dashboard/settings/notifications",
    icon: Bell,
    title: "Notifications",
    description: "Choose which in-app updates you receive.",
  },
  {
    href: "/dashboard/settings/plan",
    icon: CreditCard,
    title: "Plan & usage",
    description: "Entitlements, usage, and plan options.",
  },
];

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [preferences, account] = await Promise.all([getUserPreferences(user.id), usageFor(user.id)]);
  const avatarUrl = user.avatarKey ? `/api/account/avatar?v=${user.avatarUpdatedAt?.getTime() ?? 0}` : null;
  const planLabel = account.plan.charAt(0).toUpperCase() + account.plan.slice(1);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, security, and workspace preferences."
      />

      <section className="rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={user.name} src={avatarUrl} className="h-14 w-14 text-[17px]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[16px] font-semibold tracking-[-0.02em] text-ink">{user.name}</h2>
              <Badge tone={user.suspendedAt ? "danger" : "success"} dot>{user.suspendedAt ? "Suspended" : "Active"}</Badge>
              <Badge tone={account.plan === "free" ? "neutral" : "brand"}>{planLabel}</Badge>
            </div>
            <p className="mt-0.5 truncate text-[12px] text-muted">{user.email}</p>
            <p className="mt-1 text-[10.5px] text-faint">Member since {formatDate(user.createdAt, { timeZone: preferences.timezone, dateFormat: preferences.dateFormat })}</p>
          </div>
          <ButtonLink href="/dashboard/settings/profile" size="sm" variant="secondary">Edit profile <ArrowUpRight className="h-3.5 w-3.5" /></ButtonLink>
        </div>
      </section>

      <div className="grid gap-2 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-xs transition-colors hover:border-line-strong hover:bg-subtle/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-muted transition-colors group-hover:text-ink">
              <section.icon className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                {section.title}
                <ArrowUpRight className="h-3 w-3 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="mt-0.5 block text-[11px] leading-5 text-muted">{section.description}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/40 px-3.5 py-3 text-[11px] leading-5 text-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
        <p>Your data stays private. Profile images are served through an authenticated route, sessions are tracked server-side, and account changes are recorded in the audit log.</p>
      </div>
    </div>
  );
}

export const metadata = { title: "Settings" };
