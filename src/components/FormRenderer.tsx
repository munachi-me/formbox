"use client";

import { useState } from "react";
import Image from "next/image";
import type { Form, AnswerValue } from "@/db/schema";
import { QuestionFields } from "./QuestionFields";
import { Button, FieldError, Input, Label, Progress } from "./ui";
import { BrandMark } from "./brand";
import { CheckCircle2, CircleAlert, LockKeyhole } from "lucide-react";
import { validateAnswer, type AnswerQuestion } from "@/lib/answers";
import { cn } from "@/lib/utils";

type PublicForm = Pick<Form, "title" | "description" | "slug" | "status" | "settings">;

function isEmpty(value: AnswerValue) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

export function FormRenderer({
  form,
  questions,
  preview = false,
  embedded = false,
  initialCount = 0,
  unavailable = false,
  coverUrl,
}: {
  form: PublicForm;
  questions: AnswerQuestion[];
  preview?: boolean;
  embedded?: boolean;
  initialCount?: number;
  unavailable?: boolean;
  coverUrl?: string;
}) {
  const [values, setValues] = useState<Record<string, AnswerValue>>(() =>
    Object.fromEntries(
      questions
        .filter((q) => q.settings.defaultValue !== undefined && q.settings.defaultValue !== "")
        .map((q) => {
          const raw = q.settings.defaultValue!;
          return [
            q.id,
            q.type === "number" ? Number(raw) : q.type === "yes_no" ? raw === "true" : raw,
          ] as [string, AnswerValue];
        })
    )
  );
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");

  const closed =
    !preview &&
    (unavailable ||
      form.status !== "published" ||
      form.settings.closed ||
      Boolean(form.settings.responseLimit && initialCount >= form.settings.responseLimit));

  const required = questions.filter((q) => q.required);
  const requiredAnswered = required.filter((q) => !isEmpty(values[q.id] ?? null)).length;
  const progress = required.length ? requiredAnswered / required.length : 1;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return;
    const errs: Record<string, string> = {};
    for (const q of questions) {
      const message = validateAnswer(q, values[q.id] ?? null);
      if (message) errs[q.id] = message;
    }
    if (form.settings.collectEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Enter a valid email address";
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      document
        .getElementById(`question-${Object.keys(errs)[0]}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (busy) return;
    setBusy(true);
    setServerError("");
    try {
      const r = await fetch(`/api/public/${form.slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: questions.map((q) => ({ questionId: q.id, value: values[q.id] ?? null })),
          respondentEmail: email,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Submission failed");
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "relative bg-canvas px-4",
        embedded ? "py-8" : "min-h-screen py-8 sm:py-14"
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 grid-paper opacity-40" />
      <div className="relative mx-auto max-w-[660px]">
        <div className="mb-6 flex items-center justify-center gap-2">
          <BrandMark className="h-6 w-6 rounded-md" />
          <span className="text-[12px] font-semibold tracking-[-0.01em] text-muted">FormBox</span>
          {preview && (
            <span className="ml-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Preview
            </span>
          )}
        </div>

        {success ? (
          <div className="animate-scale-in rounded-2xl border border-line bg-surface px-6 py-16 text-center shadow-sm sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-7 w-7 text-emerald-500" />
            </span>
            <h1 className="mt-6 text-[24px] font-semibold tracking-[-0.02em] text-ink">
              Response submitted
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-7 text-muted">
              {form.settings.confirmationMessage}
            </p>
            <div className="mt-8 flex items-center justify-center gap-1.5 text-[10.5px] text-faint">
              <BrandMark className="h-4 w-4 rounded-[5px]" />
              Collected with FormBox
            </div>
          </div>
        ) : closed ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-16 text-center shadow-sm sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-subtle">
              <LockKeyhole className="h-6 w-6 text-muted" />
            </span>
            <h1 className="mt-6 text-[24px] font-semibold tracking-[-0.02em] text-ink">
              This form is closed
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-7 text-muted">
              {unavailable
                ? "This form is temporarily unavailable because its owner has reached an account response limit. Please try again later."
                : "This form is no longer accepting responses."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            {coverUrl && (
              <div className="relative h-44 w-full sm:h-52">
                <Image
                  src={coverUrl}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="660px"
                />
              </div>
            )}
            <div className="h-1 bg-brand" />
            <form onSubmit={submit} noValidate>
              <div className="border-b border-line px-6 pb-7 pt-8 sm:px-9">
                <h1 className="text-balance text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[30px]">
                  {form.title}
                </h1>
                {form.description && (
                  <p className="mt-3 whitespace-pre-wrap text-[13px] leading-7 text-muted">
                    {form.description}
                  </p>
                )}
                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="text-[10.5px] text-faint">
                    <span className="text-danger">*</span> Required fields
                  </p>
                  {required.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Progress value={progress} className="w-20" />
                      <span className="text-[10px] tabular-nums text-faint">
                        {requiredAnswered}/{required.length}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="divide-y divide-line">
                {form.settings.collectEmail && (
                  <div id="question-email" className="px-6 py-6 sm:px-9">
                    <Label htmlFor="respondent-email" className="text-[13px]">
                      Your email <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="respondent-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 h-10"
                    />
                    <FieldError message={errors.email} />
                  </div>
                )}
                {questions.map((q, i) => (
                  <div key={q.id} id={`question-${q.id}`} className="px-6 py-6 sm:px-9">
                    <div className="mb-3.5 flex items-start gap-2.5">
                      <span className="mt-0.5 font-mono text-[10px] text-faint">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium leading-6 text-ink">
                          {q.title}
                          {q.required && <span className="ml-1 text-danger">*</span>}
                        </p>
                        {q.description && (
                          <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{q.description}</p>
                        )}
                      </div>
                    </div>
                    <div className={cn("pl-0 sm:pl-7")}>
                      <QuestionFields
                        q={q}
                        value={values[q.id] ?? null}
                        onChange={(v) => {
                          setValues((old) => ({ ...old, [q.id]: v }));
                          setErrors((old) => ({ ...old, [q.id]: "" }));
                        }}
                      />
                      <FieldError message={errors[q.id]} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-line px-6 py-6 sm:px-9">
                {serverError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/8 p-3 text-[12px] text-red-700 dark:text-red-300"
                  >
                    <CircleAlert className="h-4 w-4 shrink-0" />
                    {serverError}
                  </div>
                )}
                <Button type="submit" loading={busy} disabled={preview} size="lg" className="w-full sm:w-auto">
                  {form.settings.submitButtonText}
                </Button>
                {preview && (
                  <p className="mt-2 text-[11px] text-faint">
                    Preview only — responses are not recorded.
                  </p>
                )}
                <p className="mt-4 text-[10.5px] leading-5 text-faint">
                  Your answers are sent securely to the form owner. Do not submit sensitive
                  information unless you trust the owner.
                </p>
              </div>
            </form>
          </div>
        )}

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-faint">
          Made with <span className="font-semibold text-muted">FormBox</span>
        </p>
      </div>
    </div>
  );
}
