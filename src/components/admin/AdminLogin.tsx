"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { BrandMark } from "@/components/brand";

export function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080c0a] px-4 py-10">
      <div className="pointer-events-none absolute inset-0 opacity-[0.12] dot-grid" />
      <div className="pointer-events-none absolute left-1/2 top-1/4 h-72 w-[520px] -translate-x-1/2 rounded-full bg-[#3ad4a7]/10 blur-[110px]" />

      <div className="relative w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[11px] text-white/40 transition-colors hover:text-white/70">
            <ArrowLeft className="h-3 w-3" /> Back to FormBox
          </Link>
          <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/35">
            Restricted
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl backdrop-blur-sm sm:p-7">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8 rounded-lg bg-[#3ad4a7] text-[#04140f]" />
            <div>
              <p className="text-[13.5px] font-semibold text-white">FormBox</p>
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/35">Control center</p>
            </div>
          </div>

          <div className="mt-8">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3ad4a7]/20 bg-[#3ad4a7]/10 text-[#3ad4a7]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h1 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-white">
              Administrator sign in
            </h1>
            <p className="mt-1 text-[11.5px] leading-5 text-white/45">
              Credentials are server-side secrets. Sessions last eight hours.
            </p>
          </div>

          {!configured ? (
            <div role="alert" className="mt-6 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-[11.5px] leading-5 text-amber-200">
              Admin access is not configured. Set <span className="font-mono">ADMIN_USERNAME</span>,{" "}
              <span className="font-mono">ADMIN_PASSWORD</span>, and{" "}
              <span className="font-mono">ADMIN_SESSION_SECRET</span> on the server.
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <Field label={<span className="text-white/70">Username</span>} htmlFor="admin-user">
                <Input
                  id="admin-user"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/25 focus:border-[#3ad4a7]/60 focus:ring-[#3ad4a7]/15"
                />
              </Field>
              <Field label={<span className="text-white/70">Password</span>} htmlFor="admin-pass">
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/25" />
                  <Input
                    id="admin-pass"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="border-white/10 bg-white/[0.04] pl-8 text-white placeholder:text-white/25 focus:border-[#3ad4a7]/60 focus:ring-[#3ad4a7]/15"
                  />
                </div>
              </Field>
              {error && <p role="alert" className="text-[11.5px] text-red-300">{error}</p>}
              <Button
                type="submit"
                loading={busy}
                className="w-full bg-[#3ad4a7] text-[#04140f] hover:bg-[#5be3bb]"
              >
                Sign in to admin
              </Button>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-[10px] leading-5 text-white/25">
          Failed attempts are rate-limited. Do not share administrator credentials.
        </p>
      </div>
    </main>
  );
}
