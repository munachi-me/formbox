"use client";

import Link from "next/link";
import { Logo } from "@/components/brand";
import { Button, ButtonLink } from "@/components/ui";
import { CircleAlert } from "lucide-react";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-sm">
        <Logo />
        <span className="mt-8 flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-danger">
          <CircleAlert className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.02em] text-ink">
          This page is temporarily unavailable
        </h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          Your information has not been deleted. Please try again shortly. If the problem continues,
          contact the site administrator.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={reset}>Try again</Button>
          <ButtonLink href="/" variant="outline">Home</ButtonLink>
        </div>
        <p className="mt-6 text-[11px] text-faint">
          Or <Link href="/contact" className="underline underline-offset-4 hover:text-ink">contact us</Link>.
        </p>
      </div>
    </main>
  );
}
