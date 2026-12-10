import { getCurrentUser } from "@/lib/auth";
import { UsagePanel } from "@/components/UsagePanel";
import { SettingsClient } from "@/components/SettingsClient";
export default async function SettingsPage(){const user=(await getCurrentUser())!;return <div className="space-y-5"><UsagePanel userId={user.id}/><SettingsClient user={{name:user.name,email:user.email}}/></div>}
