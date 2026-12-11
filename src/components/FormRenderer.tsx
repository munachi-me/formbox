"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { AnswerValue, Form, FormPage } from "@/db/schema";
import { QuestionFields } from "./QuestionFields";
import { Button, FieldError, Input, Label, Progress } from "./ui";
import { BrandMark } from "./brand";
import { CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, LockKeyhole } from "lucide-react";
import { validateAnswer, type AnswerQuestion } from "@/lib/answers";
import { visibleQuestions } from "@/lib/conditions";
import { cn } from "@/lib/utils";

type PublicForm = Pick<Form, "title" | "description" | "slug" | "status" | "settings">;
type PublicPage = Pick<FormPage, "title" | "description" | "position">;

function isEmpty(value: AnswerValue) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

function trackEvent(slug: string, visitorId: string, eventType: "view" | "start") {
  return fetch(`/api/public/${slug}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorId, eventType }),
    keepalive: true,
  }).catch(() => undefined);
}

export function FormRenderer({
  form,
  questions,
  pages,
  preview = false,
  embedded = false,
  initialCount = 0,
  unavailable = false,
  coverUrl,
}: {
  form: PublicForm;
  questions: AnswerQuestion[];
  pages: PublicPage[];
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
          return [q.id, q.type === "number" ? Number(raw) : q.type === "yes_no" ? raw === "true" : raw] as [string, AnswerValue];
        })
    )
  );
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const visitorId = useRef("");
  const startedAt = useRef(new Date().toISOString());
  const started = useRef(false);

  useEffect(() => {
    if (preview) return;
    let id = "";
    try {
      const key = `formbox:visitor:${form.slug}`;
      id = localStorage.getItem(key) ?? "";
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(key, id);
      }
    } catch {
      id = crypto.randomUUID();
    }
    visitorId.current = id;
    startedAt.current = new Date().toISOString();
    void trackEvent(form.slug, id, "view");
  }, [form.slug, preview]);

  const theme = form.settings.theme ?? {};
  const visible = useMemo(
    () => visibleQuestions(questions.map((question) => ({ ...question, page: question.page ?? 0 })), values),
    [questions, values]
  );
  const pageCount = Math.max(1, pages.length);
  const populatedPages = useMemo(
    () => Array.from({ length: pageCount }, (_, index) => index).filter((index) => visible.some((question) => (question.page ?? 0) === index)),
    [pageCount, visible]
  );
  const pageOrder = useMemo(() => (populatedPages.length ? populatedPages : [0]), [populatedPages]);

  useEffect(() => {
    if (!pageOrder.includes(pageIndex)) setPageIndex(pageOrder[0]);
  }, [pageIndex, pageOrder]);

  const currentQuestions = visible.filter((question) => (question.page ?? 0) === pageIndex);
  const pagePosition = Math.max(0, pageOrder.indexOf(pageIndex));
  const firstPage = pageOrder[0];
  const required = visible.filter((question) => question.required);
  const requiredAnswered = required.filter((question) => !isEmpty(values[question.id] ?? null)).length;
  const progress = required.length ? requiredAnswered / required.length : 1;
  const isLastPage = pagePosition === pageOrder.length - 1;
  const pageMeta = pages[pageIndex];

  const closed =
    !preview &&
    (unavailable ||
      form.status !== "published" ||
      form.settings.closed ||
      Boolean(form.settings.responseLimit && initialCount >= form.settings.responseLimit));

  const style = {
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    ...(theme.accentColor
      ? {
          "--brand": theme.accentColor,
          "--brand-hover": theme.accentColor,
          "--brand-strong": theme.accentColor,
          "--brand-soft": `${theme.accentColor}1a`,
          "--brand-contrast": "#ffffff",
        }
      : {}),
  } as React.CSSProperties;

  const width = theme.width === "narrow" ? "max-w-[540px]" : theme.width === "wide" ? "max-w-[820px]" : "max-w-[660px]";

  function markStart() {
    if (preview || started.current) return;
    started.current = true;
    if (visitorId.current) void trackEvent(form.slug, visitorId.current, "start");
  }

  function setAnswer(questionId: string, value: AnswerValue) {
    markStart();
    setValues((current) => ({ ...current, [questionId]: value }));
    setErrors((current) => ({ ...current, [questionId]: "" }));
  }

  function validateCurrentPage() {
    const nextErrors: Record<string, string> = {};
    for (const question of currentQuestions) {
      const message = validateAnswer(question, values[question.id] ?? null);
      if (message) nextErrors[question.id] = message;
    }
    if (form.settings.collectEmail && pageIndex === firstPage && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const first = Object.keys(nextErrors)[0];
      setTimeout(() => document.getElementById(`question-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 40);
      return false;
    }
    return true;
  }

  function nextPage() {
    if (!validateCurrentPage()) return;
    const next = pageOrder[pagePosition + 1];
    if (next !== undefined) {
      setPageIndex(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function previousPage() {
    const previous = pageOrder[pagePosition - 1];
    if (previous !== undefined) {
      setPageIndex(previous);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (preview) return;
    const nextErrors: Record<string, string> = {};
    for (const question of visible) {
      const message = validateAnswer(question, values[question.id] ?? null);
      if (message) nextErrors[question.id] = message;
    }
    if (form.settings.collectEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      const firstInvalid = visible.find((question) => nextErrors[question.id]);
      if (firstInvalid) setPageIndex(firstInvalid.page ?? 0);
      const firstKey = firstInvalid?.id ?? "email";
      setTimeout(() => document.getElementById(`question-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      return;
    }
    if (busy) return;
    setBusy(true);
    setServerError("");
    try {
      const response = await fetch(`/api/public/${form.slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: visible.map((question) => ({ questionId: question.id, value: values[question.id] ?? null })),
          respondentEmail: email,
          visitorId: visitorId.current || undefined,
          startedAt: startedAt.current,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Submission failed");
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const redirectUrl = form.settings.success?.redirectUrl;
  useEffect(() => {
    if (!success || !redirectUrl) return;
    const timer = setTimeout(() => window.location.assign(redirectUrl), 1200);
    return () => clearTimeout(timer);
  }, [redirectUrl, success]);

  return (
    <div
      className={cn("relative bg-canvas px-4", embedded ? "py-8" : "min-h-screen py-8 sm:py-14", theme.fontFamily === "serif" && "font-serif", theme.fontFamily === "mono" && "font-mono")}
      style={style}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 grid-paper opacity-40" />
      <div className={cn("relative mx-auto", width)}>
        <div className="mb-6 flex items-center justify-center gap-2">
          {form.settings.logoUrl ? (
            <Image src={form.settings.logoUrl} alt="" width={26} height={26} unoptimized className="h-6 w-6 rounded-md object-cover" />
          ) : (
            <BrandMark className="h-6 w-6 rounded-md" />
          )}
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
              {form.settings.success?.title || "Response submitted"}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-7 text-muted">
              {form.settings.success?.message || form.settings.confirmationMessage}
            </p>
            {redirectUrl ? <p className="mt-4 text-[10.5px] text-faint">Redirecting…</p> : null}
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
            <h1 className="mt-6 text-[24px] font-semibold tracking-[-0.02em] text-ink">This form is closed</h1>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-7 text-muted">
              {unavailable
                ? "This form is temporarily unavailable because its owner has reached an account response limit. Please try again later."
                : "This form is no longer accepting responses."}
            </p>
          </div>
        ) : (
          <div className={cn("overflow-hidden rounded-2xl border border-line bg-surface shadow-sm", theme.layout === "plain" && "border-0 bg-transparent shadow-none")}>
            {coverUrl && (
              <div className="relative h-44 w-full sm:h-52">
                <Image src={coverUrl} alt="" fill unoptimized className="object-cover" sizes="660px" />
              </div>
            )}
            <div className="h-1 bg-brand" />
            <form onSubmit={submit} noValidate>
              <div className="border-b border-line px-6 pb-7 pt-8 sm:px-9">
                <h1 className="text-balance text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[30px]">
                  {form.title}
                </h1>
                {form.description && <p className="mt-3 whitespace-pre-wrap text-[13px] leading-7 text-muted">{form.description}</p>}
                {pageCount > 1 && pageMeta?.title ? (
                  <div className="mt-5 rounded-lg border border-line bg-subtle/40 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Section {pagePosition + 1}</p>
                    <p className="mt-0.5 text-[13px] font-medium text-ink">{pageMeta.title}</p>
                    {pageMeta.description ? <p className="mt-0.5 text-[11px] leading-5 text-muted">{pageMeta.description}</p> : null}
                  </div>
                ) : null}
                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="text-[10.5px] text-faint">
                    <span className="text-danger">*</span> Required fields
                    {pageCount > 1 ? ` · Page ${pagePosition + 1} of ${pageOrder.length}` : ""}
                  </p>
                  {required.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Progress value={progress} className="w-20" />
                      <span className="text-[10px] tabular-nums text-faint">{requiredAnswered}/{required.length}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="divide-y divide-line">
                {form.settings.collectEmail && pageIndex === firstPage && (
                  <div id="question-email" className="px-6 py-6 sm:px-9">
                    <Label htmlFor="respondent-email" className="text-[13px]">
                      Your email <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="respondent-email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        markStart();
                        setEmail(event.target.value);
                        setErrors((current) => ({ ...current, email: "" }));
                      }}
                      placeholder="you@example.com"
                      className="mt-1.5 h-10"
                    />
                    <FieldError message={errors.email} />
                  </div>
                )}
                {currentQuestions.map((question) => {
                  const index = visible.findIndex((item) => item.id === question.id);
                  return (
                    <div key={question.id} id={`question-${question.id}`} className="px-6 py-6 sm:px-9">
                      <div className="mb-3.5 flex items-start gap-2.5">
                        <span className="mt-0.5 font-mono text-[10px] text-faint">{String(index + 1).padStart(2, "0")}</span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-medium leading-6 text-ink">
                            {question.title}
                            {question.required && <span className="ml-1 text-danger">*</span>}
                          </p>
                          {question.description && <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{question.description}</p>}
                        </div>
                      </div>
                      <div className={cn("pl-0 sm:pl-7")}>
                        <QuestionFields q={question} value={values[question.id] ?? null} onChange={(value) => setAnswer(question.id, value)} />
                        <FieldError message={errors[question.id]} />
                      </div>
                    </div>
                  );
                })}
                {currentQuestions.length === 0 ? (
                  <div className="px-6 py-10 text-center text-[12px] text-muted">No questions on this page.</div>
                ) : null}
              </div>

              <div className="border-t border-line px-6 py-6 sm:px-9">
                {serverError && (
                  <div role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/8 p-3 text-[12px] text-red-700 dark:text-red-300">
                    <CircleAlert className="h-4 w-4 shrink-0" />
                    {serverError}
                  </div>
                )}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    {pagePosition > 0 ? (
                      <Button type="button" variant="ghost" onClick={previousPage}>
                        <ChevronLeft className="h-4 w-4" /> Previous
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {!isLastPage ? (
                      <Button type="button" size="lg" onClick={nextPage}>
                        Next <ChevronRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button type="submit" loading={busy} disabled={preview} size="lg" style={theme.buttonColor ? { backgroundColor: theme.buttonColor, color: "#fff" } : undefined}>
                        {form.settings.submitButtonText}
                      </Button>
                    )}
                  </div>
                </div>
                {preview && <p className="mt-2 text-[11px] text-faint">Preview only — responses are not recorded.</p>}
                <p className="mt-4 text-[10.5px] leading-5 text-faint">
                  Your answers are sent securely to the form owner. Do not submit sensitive information unless you trust the owner.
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
