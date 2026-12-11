"use client";

import { useState } from "react";
import { AlertCircle, ArrowRight, Sparkles } from "lucide-react";
import { Alert, Button, Modal, Textarea } from "./ui";
import { useToast } from "./Toast";
import type { QuestionType } from "@/db/schema";

export type AiDraft = {
  title: string;
  description: string;
  questions: {
    type: QuestionType;
    title: string;
    description: string;
    required: boolean;
    options: string[];
  }[];
};

export function AiAssistant({
  onApply,
  available,
}: {
  onApply: (draft: AiDraft) => void;
  available: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState<AiDraft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/ai/form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Could not generate form");
      setDraft(data.draft);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate form");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink shadow-xs transition-colors hover:border-brand/40 hover:text-brand-strong"
      >
        <Sparkles className="h-3.5 w-3.5 text-brand" />
        <span className="hidden sm:inline">Generate</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="AI form assistant"
        description="Describe the form you need. Review the draft before using it."
        size="lg"
        footer={
          draft ? (
            <>
              <Button variant="outline" onClick={() => setDraft(null)}>Start over</Button>
              <Button
                onClick={() => {
                  onApply(draft);
                  setOpen(false);
                  setDraft(null);
                  toast("Draft added. Review and edit before publishing.");
                }}
              >
                Use this draft <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <Button onClick={generate} disabled={!available || prompt.trim().length < 15} loading={loading}>
              <Sparkles className="h-3.5 w-3.5" /> Generate draft
            </Button>
          )
        }
      >
        {!available && (
          <Alert tone="warning" className="mb-4">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5" /> The AI gateway is not configured for this
              deployment.
            </span>
          </Alert>
        )}
        {!draft ? (
          <>
            <p className="mb-3 text-[12px] leading-6 text-muted">
              The result stays a draft until you review and save it. Be specific about the audience
              and the questions you need.
            </p>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Create a registration form for a technology conference. Ask for name, email, department, and preferred workshop…"
              className="min-h-32"
              maxLength={1200}
            />
            <p className="mt-1.5 text-right text-[10px] text-faint">{prompt.length}/1200</p>
          </>
        ) : (
          <div className="max-h-[50vh] overflow-y-auto">
            <p className="text-[14px] font-semibold text-ink">{draft.title}</p>
            <p className="mt-1 text-[12px] leading-6 text-muted">{draft.description}</p>
            <ol className="mt-4 space-y-2">
              {draft.questions.map((q, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg border border-line bg-surface p-2.5">
                  <span className="font-mono text-[10px] text-faint">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium text-ink">{q.title}</span>
                    <span className="text-[10.5px] text-faint">{q.type.replaceAll("_", " ")}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-[11.5px] text-danger">{error}</p>}
      </Modal>
    </>
  );
}
