"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2", className)} aria-label="FormBox home">
      <Image src="/formbox.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg object-cover" />
      <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
        Form<span className="text-brand-600 dark:text-brand-400">Box</span>
      </span>
    </Link>
  );
}

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/about", label: "About" },
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
];

export function Navbar() {
  const [open, setOpen] = React.useState(false);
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
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" aria-label="Main">
        <Logo />
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === l.href
                  ? "text-brand-700 dark:text-brand-300"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden /> Dashboard
              </Link>
              <button
                onClick={logout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-700 active:scale-[0.98]"
              >
                Start building for free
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="animate-fade-in border-t border-zinc-200 px-4 py-3 dark:border-zinc-800 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg bg-brand-600 text-sm font-medium text-white"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={logout}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg border border-zinc-300 text-sm font-medium dark:border-zinc-700"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg border border-zinc-300 text-sm font-medium dark:border-zinc-700"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg bg-brand-600 text-sm font-medium text-white"
                  >
                    Start building for free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-zinc-500 dark:text-zinc-400">
            Create. Share. Collect. Understand. The modern way to build forms
            without writing code.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
            <li><Link className="hover:text-brand-600" href="/features">Features</Link></li>
            <li><Link className="hover:text-brand-600" href="/about">About</Link></li>
            <li><Link className="hover:text-brand-600" href="/templates">Templates</Link></li>
            <li><Link className="hover:text-brand-600" href="/pricing">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Account</h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
            <li><Link className="hover:text-brand-600" href="/login">Log in</Link></li>
            <li><Link className="hover:text-brand-600" href="/register">Sign up</Link></li>
            <li><Link className="hover:text-brand-600" href="/dashboard">Dashboard</Link></li>
            <li><Link className="hover:text-brand-600" href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">Free during launch</h3>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            FormBox is free while in initial release. No credit card required.
          </p>
        </div>
      </div>
      <div className="border-t border-zinc-200 py-5 text-center text-xs text-zinc-400 dark:border-zinc-800">
        © {new Date().getFullYear()} FormBox. Built for creators, teams, and businesses. · <Link href="/privacy" className="hover:text-brand-600">Privacy</Link> · <Link href="/terms" className="hover:text-brand-600">Terms</Link>
      </div>
    </footer>
  );
}
