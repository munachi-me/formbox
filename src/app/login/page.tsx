import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
export default function Login(){return <Suspense><AuthForm mode="login"/></Suspense>}

export const metadata = { title: "Log in" };
