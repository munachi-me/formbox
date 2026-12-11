import type {
  DateFormatPreference,
  FormSortPreference,
  FormsViewPreference,
  ThemePreference,
} from "@/db/schema";

export type { DateFormatPreference, FormSortPreference, FormsViewPreference, ThemePreference };

export interface UserPreferenceValues {
  theme: ThemePreference;
  timezone: string;
  dateFormat: DateFormatPreference;
  defaultFormSort: FormSortPreference;
  defaultFormsView: FormsViewPreference;
  notifyResponses: boolean;
  notifyUsage: boolean;
  notifySecurity: boolean;
}

export const defaultPreferences: UserPreferenceValues = {
  theme: "system",
  timezone: "UTC",
  dateFormat: "medium",
  defaultFormSort: "updated",
  defaultFormsView: "list",
  notifyResponses: true,
  notifyUsage: true,
  notifySecurity: true,
};

export const DATE_FORMAT_OPTIONS: { value: DateFormatPreference; label: string; example: string }[] = [
  { value: "medium", label: "Month name", example: "Dec 10, 2026" },
  { value: "dmy", label: "Day first", example: "10/12/2026" },
  { value: "mdy", label: "Month first", example: "12/10/2026" },
  { value: "iso", label: "ISO", example: "2026-12-10" },
];

export const FORM_SORT_OPTIONS: { value: FormSortPreference; label: string }[] = [
  { value: "updated", label: "Recently updated" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name (A–Z)" },
  { value: "responses", label: "Most responses" },
];

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

export function resolveTheme(theme: ThemePreference, prefersDark: boolean): "light" | "dark" {
  return theme === "system" ? (prefersDark ? "dark" : "light") : theme;
}
