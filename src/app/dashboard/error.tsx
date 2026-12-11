"use client";

import { Button } from "@/components/ui";
import { CircleAlert } from "lucide-react";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-danger">
        <CircleAlert className="h-5 w-5" />
      </span>
      <h2 className="mt-5 text-lg font-semibold tracking-[-0.01em] text-ink">Something went wrong</h2>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-muted">
        We could not load this page. Your data has not been changed.
      </p>
      <Button className="mt-5" onClick={reset}>Try again</Button>
    </div>
  );
}
