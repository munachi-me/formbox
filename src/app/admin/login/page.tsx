import { redirect } from "next/navigation";
import { adminConfigured,adminSession } from "@/lib/admin-auth";
import { AdminLogin } from "@/components/admin/AdminLogin";
export default async function Page(){if(await adminSession())redirect("/admin");return <AdminLogin configured={adminConfigured()}/>}

export const metadata = { title: "Admin sign in" };
