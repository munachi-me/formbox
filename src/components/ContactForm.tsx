"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (subject.trim().length < 3) return setError("Enter a subject.");
    if (message.trim().length < 20) return setError("Please add a little more detail (at least 20 characters).");
    setLoading(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message, website }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not send your message");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your message");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-ink">Message received.</h2>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          Your message is now in the FormBox contact inbox. Email delivery is not configured in this release, so the team will review it here.
        </p>
        <div className="mt-5 rounded-lg border border-line bg-canvas/50 p-3 text-[11.5px] leading-5 text-muted">
          Need a direct reply? You can also email{" "}
          <a href="mailto:munachinedu4jesus123@gmail.com" className="font-medium text-brand-strong underline underline-offset-4 dark:text-brand">
            munachinedu4jesus123@gmail.com
          </a>.
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { setSent(false); setName(""); setEmail(""); setSubject(""); setMessage(""); }}>
            Send another message
          </Button>
          <Link href="/templates" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium text-ink hover:bg-subtle">
            Browse templates <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">Send a message</p>
          <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">How can we help?</h2>
        </div>
        <Send className="h-5 w-5 text-brand" />
      </div>
      <div className="mt-5 space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Your name" htmlFor="contact-name">
            <Input id="contact-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Jane Doe" autoComplete="name" required />
          </Field>
          <Field label="Email address" htmlFor="contact-email">
            <Input id="contact-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="jane@example.com" autoComplete="email" required />
          </Field>
        </div>
        <Field label="Subject" htmlFor="contact-subject">
          <Input id="contact-subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="What is this about?" required />
        </Field>
        <Field label="Message" htmlFor="contact-message" hint={`${message.length}/4000`}>
          <Textarea id="contact-message" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share the details so we can help." className="min-h-[150px]" required />
        </Field>
        <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input id="contact-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/8 px-3 py-2 text-[12px] text-red-700 dark:text-red-300">{error}</p>
        )}
        <Button type="submit" loading={loading} className="w-full sm:w-auto">
          Send message <ArrowRight className="h-3.5 w-3.5" />
        </Button>
        <p className="text-[10.5px] leading-5 text-faint">
          Messages are stored in the FormBox inbox and are only visible to administrators. Do not include passwords or sensitive account credentials.
        </p>
      </div>
    </form>
  );
}
