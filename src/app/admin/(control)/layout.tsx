import { redirect } from "next/navigation";
import { adminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/AdminShell";
export const dynamic="force-dynamic";
export default async function AdminLayout({children}:{children:React.ReactNode}){const admin=await adminSession();if(!admin)redirect("/admin/login");return <AdminShell identity={admin}>{children}</AdminShell>}

export const metadata = { title: { default: "Admin · FormBox", template: "%s · Admin · FormBox" } };
