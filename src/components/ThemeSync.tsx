"use client";

import { useEffect } from "react";
import { applyThemePreference, storeThemePreference } from "@/lib/theme";
import type { ThemePreference } from "@/lib/preferences-shared";

export function ThemeSync({ theme }: { theme: ThemePreference }) {
  useEffect(() => {
    storeThemePreference(theme);
    applyThemePreference(theme);
  }, [theme]);
  return null;
}
