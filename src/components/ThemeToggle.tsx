"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  applyThemePreference,
  readThemePreference,
  storeThemePreference,
} from "@/lib/theme";
import { resolveTheme, type ThemePreference } from "@/lib/preferences-shared";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = React.useState<ThemePreference>("system");
  const [resolved, setResolved] = React.useState<"light" | "dark">("light");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const initial = readThemePreference();
    setTheme(initial);
    applyThemePreference(initial);
    setResolved(resolveTheme(initial, window.matchMedia("(prefers-color-scheme: dark)").matches));
    setMounted(true);
  }, []);

  React.useEffect(() => {
    applyThemePreference(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      const next = resolveTheme(theme, media.matches);
      setResolved(next);
      if (theme === "system") applyThemePreference("system");
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);

  const cycle = () => {
    const next: ThemePreference = resolved === "dark" ? "light" : "dark";
    setTheme(next);
    storeThemePreference(next);
    applyThemePreference(next);
    void fetch("/api/account/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => {});
  };

  const Icon = resolved === "dark" ? Sun : Moon;
  const label = resolved === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      onClick={cycle}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
        className
      )}
    >
      {mounted ? <Icon className="h-4 w-4" /> : <Sun className="h-4 w-4 opacity-40" />}
    </button>
  );
}
