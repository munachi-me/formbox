import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";
export const dynamic="force-dynamic";
export default async function DashboardLayout({children}:{children:React.ReactNode}){const user=await getCurrentUser();if(!user)redirect("/login");return <DashboardShell user={{name:user.name,email:user.email}}>{children}</DashboardShell>}

export const metadata = { title: { default: "Workspace · FormBox", template: "%s · FormBox" } };
