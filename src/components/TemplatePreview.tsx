"use client";

import { QuestionFields } from "@/components/QuestionFields";
import { Button } from "@/components/ui";
import type { TemplateQuestion } from "@/lib/templates";
import { cn } from "@/lib/utils";

export function TemplatePreview({
  title,
  description,
  questions,
  className,
}: {
  title: string;
  description: string;
  questions: TemplateQuestion[];
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-line bg-surface shadow-sm", className)}>
      <div className="h-1.5 bg-brand" />
      <div className="border-b border-line px-6 py-7 sm:px-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full border border-line bg-canvas px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
            Form preview
          </span>
          <span className="text-[11px] text-faint">{questions.length} questions</span>
        </div>
        <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-ink sm:text-[26px]">{title}</h2>
        <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted">{description}</p>
      </div>
      <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-8">
        {questions.map((question, index) => (
          <div key={`${question.title}-${index}`} className="space-y-2.5">
            <div>
              <p className="text-[13px] font-medium leading-5 text-ink">
                {question.title}
                {question.required && <span className="ml-1 text-brand-strong">*</span>}
              </p>
              {question.description && (
                <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{question.description}</p>
              )}
            </div>
            <QuestionFields
              q={{ ...question, id: `preview-${index}` }}
              value={null}
              onChange={() => undefined}
              disabled
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/50 px-6 py-4 sm:px-8">
        <span className="text-[11px] text-faint">This is a preview. Responses are not collected here.</span>
        <Button disabled>Submit</Button>
      </div>
    </div>
  );
}
