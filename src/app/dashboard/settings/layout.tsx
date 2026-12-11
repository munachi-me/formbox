import { SettingsNav } from "@/components/settings/SettingsNav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1000px] gap-5 lg:grid-cols-[196px_minmax(0,1fr)] lg:items-start">
      <aside className="lg:sticky lg:top-20">
        <SettingsNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
