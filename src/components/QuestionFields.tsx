"use client";

import type { AnswerValue } from "@/db/schema";
import { Input, Textarea, Select } from "./ui";
import type { AnswerQuestion } from "@/lib/answers";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuestionFields({
  q,
  value,
  onChange,
  disabled = false,
}: {
  q: AnswerQuestion;
  value: AnswerValue;
  onChange: (v: AnswerValue) => void;
  disabled?: boolean;
}) {
  const options = q.options ?? [];
  const placeholder = q.settings.placeholder ?? "Your answer";

  switch (q.type) {
    case "short_text":
    case "email":
    case "phone":
      return (
        <Input
          type={q.type === "email" ? "email" : q.type === "phone" ? "tel" : "text"}
          placeholder={placeholder}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={q.required}
          className="h-10"
        />
      );
    case "long_text":
      return (
        <Textarea
          placeholder={placeholder}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={q.required}
          className="min-h-[110px]"
        />
      );
    case "number":
      return (
        <Input
          type="number"
          placeholder={placeholder}
          value={typeof value === "number" ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
          disabled={disabled}
          required={q.required}
          className="h-10"
        />
      );
    case "date":
      return (
        <Input
          type="date"
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={q.required}
          className="h-10"
        />
      );
    case "dropdown":
      return (
        <Select
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={q.required}
          className="h-10"
        >
          <option value="">Select an option</option>
          {options.map((option, i) => (
            <option key={i} value={option}>{option}</option>
          ))}
        </Select>
      );
    case "single_choice":
      return (
        <div className="space-y-2">
          {options.map((option, i) => {
            const checked = value === option;
            return (
              <label
                key={i}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[13px] transition-colors",
                  checked
                    ? "border-brand bg-brand-soft text-ink"
                    : "border-line bg-surface text-ink hover:border-line-strong"
                )}
              >
                <input
                  type="radio"
                  name={q.id}
                  value={option}
                  checked={checked}
                  onChange={() => onChange(option)}
                  disabled={disabled}
                  required={q.required}
                  className="h-3.5 w-3.5 accent-brand"
                />
                {option}
              </label>
            );
          })}
        </div>
      );
    case "multiple_choice":
      return (
        <div className="space-y-2">
          {options.map((option, i) => {
            const values = Array.isArray(value) ? value : [];
            const checked = values.includes(option);
            return (
              <label
                key={i}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[13px] transition-colors",
                  checked
                    ? "border-brand bg-brand-soft text-ink"
                    : "border-line bg-surface text-ink hover:border-line-strong"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    onChange(e.target.checked ? [...values, option] : values.filter((v) => v !== option))
                  }
                  disabled={disabled}
                  className="h-3.5 w-3.5 rounded accent-brand"
                />
                {option}
              </label>
            );
          })}
        </div>
      );
    case "yes_no":
      return (
        <div className="flex gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              disabled={disabled}
              onClick={() => onChange(v)}
              className={cn(
                "h-9 rounded-lg border px-6 text-[13px] font-medium transition-colors disabled:opacity-50",
                value === v
                  ? "border-brand bg-brand-soft text-brand-strong"
                  : "border-line bg-surface text-ink hover:border-line-strong"
              )}
            >
              {v ? "Yes" : "No"}
            </button>
          ))}
        </div>
      );
    case "rating":
      return (
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: q.settings.maxRating ?? 5 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange(n)}
              aria-label={`${n} star${n === 1 ? "" : "s"}`}
              className="rounded p-0.5 transition-transform hover:scale-110 disabled:opacity-50"
            >
              <Star
                className={cn(
                  "h-8 w-8",
                  typeof value === "number" && n <= value
                    ? "fill-amber-400 text-amber-400"
                    : "text-line-strong"
                )}
              />
            </button>
          ))}
        </div>
      );
    case "linear_scale":
      return (
        <div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              { length: (q.settings.scaleMax ?? 5) - (q.settings.scaleMin ?? 1) + 1 },
              (_, i) => i + (q.settings.scaleMin ?? 1)
            ).map((n) => (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onChange(n)}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-lg border text-[12.5px] font-medium transition-colors disabled:opacity-50",
                  value === n
                    ? "border-brand bg-brand text-brand-contrast"
                    : "border-line bg-surface text-ink hover:border-line-strong"
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10.5px] text-faint">
            <span>{q.settings.minLabel}</span>
            <span>{q.settings.maxLabel}</span>
          </div>
        </div>
      );
  }
}
