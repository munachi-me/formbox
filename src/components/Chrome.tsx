"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "./brand";
import { cn } from "@/lib/utils";

const NAV_LINKS: {
  href: string;
  label: string;
  children?: { href: string; label: string; description: string }[];
}[] = [
  { href: "/features", label: "Features" },
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
  {
    href: "/how-it-works",
    label: "Resources",
    children: [
      { href: "/how-it-works", label: "How it works", description: "Build, share, and understand responses." },
      { href: "/use-cases", label: "Use cases", description: "Templates and workflows for real teams." },
      { href: "/faq", label: "FAQ", description: "Plans, data, limits, and account answers." },
      { href: "/contact", label: "Contact", description: "Send a message to the FormBox team." },
    ],
  },
  { href: "/about", label: "About" },
];

function navActive(pathname: string, link: (typeof NAV_LINKS)[number]) {
  return pathname === link.href || Boolean(link.children?.some((child) => pathname === child.href));
}

export function Navbar() {
  const [open, setOpen] = React.useState(false);
  const [resourcesOpen, setResourcesOpen] = React.useState(false);
  const [user, setUser] = React.useState<{ name: string; email: string } | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.user && setUser(d.user))
      .catch(() => {});
  }, [pathname]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 glass">
      <nav
        className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8"
        aria-label="Main"
      >
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => {
            const active = navActive(pathname, l);
            if (l.children) {
              return (
                <div key={l.href} className="relative">
                  <button
                    type="button"
                    onClick={() => setResourcesOpen((value) => !value)}
                    aria-expanded={resourcesOpen}
                    aria-haspopup="menu"
                    className={cn(
                      "relative inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                      active || resourcesOpen ? "text-ink" : "text-muted hover:text-ink"
                    )}
                  >
                    {l.label}
                    <ChevronDown className={cn("h-3 w-3 transition-transform", resourcesOpen && "rotate-180")} />
                    {active && <span className="absolute inset-x-2.5 -bottom-[11px] h-px bg-ink" />}
                  </button>
                  {resourcesOpen && (
                    <>
                      <button type="button" aria-label="Close resources menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setResourcesOpen(false)} />
                      <div className="absolute left-1/2 top-full z-50 mt-2 w-72 -translate-x-1/2 rounded-xl border border-line bg-elevated p-1.5 shadow-lg" role="menu">
                        {l.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setResourcesOpen(false)}
                            className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-subtle"
                            role="menuitem"
                          >
                            <span className="block text-[12.5px] font-medium text-ink">{child.label}</span>
                            <span className="mt-0.5 block text-[10.5px] leading-4 text-muted">{child.description}</span>
                          </Link>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "relative rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                  active ? "text-ink" : "text-muted hover:text-ink"
                )}
              >
                {l.label}
                {active && <span className="absolute inset-x-2.5 -bottom-[11px] h-px bg-ink" />}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden /> Dashboard
              </Link>
              <button
                onClick={logout}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden /> Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-[13px] font-medium text-brand-contrast shadow-xs transition-colors hover:bg-brand-hover"
              >
                Start free
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-line bg-surface px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <React.Fragment key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-lg px-2.5 py-2.5 text-[13px] font-medium",
                    navActive(pathname, l) ? "bg-subtle text-ink" : "text-muted hover:bg-subtle hover:text-ink"
                  )}
                >
                  {l.label}
                </Link>
                {l.children && (
                  <div className="mb-1 ml-2 border-l border-line pl-2">
                    {l.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "block rounded-lg px-2.5 py-2 text-[12px]",
                          pathname === child.href ? "text-ink" : "text-muted hover:bg-subtle hover:text-ink"
                        )}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex h-9 items-center justify-center rounded-lg bg-brand text-[13px] font-medium text-brand-contrast"
                >
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="flex h-9 items-center justify-center rounded-lg border border-line text-[13px] font-medium text-ink"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex h-9 items-center justify-center rounded-lg border border-line text-[13px] font-medium text-ink"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex h-9 items-center justify-center rounded-lg bg-brand text-[13px] font-medium text-brand-contrast"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/templates", label: "Templates" },
      { href: "/pricing", label: "Pricing" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/use-cases", label: "Use cases" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/register", label: "Create account" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div className="max-w-xs sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 text-[13px] leading-6 text-muted">
              Create. Share. Collect. Understand. Forms that feel considered — from the first
              question to the last response.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-[11px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Free plan available · No card required
            </div>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
                {column.title}
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-muted transition-colors hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[11.5px] text-faint">
            © {new Date().getFullYear()} FormBox. Your data stays yours.
          </p>
          <div className="flex items-center gap-4 text-[11.5px] text-faint">
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <Link href="/contact" className="hover:text-ink">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
