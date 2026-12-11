"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, LayoutTemplate, Sparkles, Star } from "lucide-react";
import { Button, Field, Input } from "./ui";
import { Logo } from "./brand";
import { ThemeToggle } from "./ThemeToggle";
import type { FormTemplate } from "@/lib/templates";

const BENEFITS = [
  "All 12 question types",
  "Public share links",
  "Real response analytics",
  "CSV export included",
];

export function AuthForm({ mode, template }: { mode: "login" | "register"; template?: FormTemplate | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const register = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [copyError, setCopyError] = useState("");
  const [loading, setLoading] = useState(false);

  const next = params.get("next");
  const switchParams = new URLSearchParams();
  if (template) switchParams.set("template", template.slug);
  if (next) switchParams.set("next", next);
  const switchHref = `${register ? "/login" : "/register"}${switchParams.size ? `?${switchParams.toString()}` : ""}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCopyError("");
    setLoading(true);
    try {
      const r = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(register ? { name, email, password } : { email, password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong");

      if (template) {
        const formResponse = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: template.name,
            description: template.description,
            templateId: template.id,
          }),
        });
        const formData = await formResponse.json().catch(() => ({}));
        if (!formResponse.ok) {
          setCopyError(
            `Your account is ready, but the template could not be copied: ${formData.error ?? "Unknown error"}. You can continue to your dashboard and create a form manually.`
          );
          return;
        }
        router.push(`/dashboard/forms/${formData.form.id}/builder`);
        router.refresh();
        return;
      }

      router.push(next?.startsWith("/dashboard") ? next : "/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.02fr_1fr]">
      {/* Editorial panel */}
      <aside className="relative hidden overflow-hidden bg-[#0b1310] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute inset-0 opacity-[0.14] dot-grid" />
        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#3ad4a7]/20 blur-[90px]" />
        <div className="relative">
          <Logo className="[&_span]:text-white" markClassName="bg-[#3ad4a7] text-[#04140f]" />
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-white/60">
            <Sparkles className="h-3 w-3 text-[#3ad4a7]" />
            FormBox workspace
          </span>
          <h1 className="mt-6 text-balance text-[38px] font-semibold leading-[1.08] tracking-[-0.04em] xl:text-[44px]">
            Every great conversation starts with a{" "}
            <span className="font-serif font-normal italic text-[#3ad4a7]">question</span>.
          </h1>
          <p className="mt-4 max-w-sm text-[13.5px] leading-7 text-white/55">
            Build beautiful forms, collect meaningful responses, and turn answers into action.
            All in one calm place.
          </p>

          <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-white/40">Live preview</p>
              <span className="flex items-center gap-1 text-[9.5px] text-[#3ad4a7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3ad4a7]" /> Collecting
              </span>
            </div>
            <p className="mt-3 text-[14px] font-medium">Customer feedback</p>
            <p className="mt-1 text-[10.5px] text-white/45">How would you rate your experience?</p>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={n <= 4 ? "h-4 w-4 fill-[#3ad4a7] text-[#3ad4a7]" : "h-4 w-4 text-white/20"}
                />
              ))}
            </div>
            <div className="mt-4 flex items-end gap-1">
              {[32, 48, 40, 66, 55, 78, 70, 92].map((h, i) => (
                <span
                  key={i}
                  className="w-2 rounded-sm bg-[#3ad4a7]/60"
                  style={{ height: `${h * 0.45}px` }}
                />
              ))}
              <span className="ml-auto text-[10px] text-white/40">128 responses today</span>
            </div>
          </div>
        </div>

        <p className="relative text-[11px] text-white/35">
          Create. Share. Collect. Understand. · Your data stays yours.
        </p>
      </aside>

      {/* Form panel */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <ThemeToggle />
        </div>

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
              {register ? "Create your account" : "Welcome back"}
            </p>
            <h2 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              {register ? "Start building today." : "Log in to FormBox."}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">
              {register
                ? "Free plan available. No credit card, no sales call."
                : "Pick up exactly where you left off."}
            </p>
          </div>

          {template && (
            <div className="mb-6 rounded-xl border border-brand/25 bg-brand-soft/60 p-3.5">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-strong shadow-xs">
                  <LayoutTemplate className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-strong">Starting with</p>
                  <p className="mt-0.5 truncate text-[12.5px] font-semibold text-ink">{template.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {template.questions.length} questions · We will copy it into your account after {register ? "sign-up" : "login"}.
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            {register && (
              <Field label="Full name" htmlFor="name">
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  autoComplete="name"
                  required
                  minLength={2}
                />
              </Field>
            )}
            <Field label="Email address" htmlFor="email">
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
            </Field>
            <Field
              label="Password"
              htmlFor="password"
              hint={register ? "8+ characters" : undefined}
            >
              <div className="relative">
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={register ? "At least 8 characters" : "Enter your password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  minLength={register ? 8 : 1}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:text-ink"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            {register && (
              <p className="text-[11px] leading-5 text-faint">
                Use at least 8 characters with one letter and one number.
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/8 px-3 py-2 text-[12px] text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
            {copyError && (
              <div role="alert" className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[12px] leading-5 text-amber-800 dark:text-amber-300">
                <p>{copyError}</p>
                <Link href="/dashboard" className="mt-1 inline-block font-medium underline underline-offset-4">Continue to dashboard</Link>
              </div>
            )}
            <Button type="submit" loading={loading} size="lg" className="w-full">
              {register ? "Create free account" : "Log in"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {register && (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-5">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  <Check className="h-3 w-3 shrink-0 text-brand" />
                  {benefit}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-6 text-center text-[12.5px] text-muted">
            {register ? "Already have an account?" : "New to FormBox?"}{" "}
            <Link
              href={switchHref}
              className="font-medium text-brand-strong underline underline-offset-4 hover:text-brand dark:text-brand"
            >
              {register ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>

        <p className="text-center text-[10.5px] text-faint">
          By continuing you agree to the{" "}
          <Link href="/terms" className="hover:text-ink">terms</Link> and{" "}
          <Link href="/privacy" className="hover:text-ink">privacy summary</Link>.
        </p>
      </div>
    </div>
  );
}
