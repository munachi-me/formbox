"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Form, Question, QuestionType, FormSettings } from "@/db/schema";
import { questionTypeEnum } from "@/db/schema";
import {
  Alert,
  Badge,
  Button,
  IconButton,
  Input,
  Label,
  Modal,
  Progress,
  Select,
  Switch,
  Textarea,
} from "./ui";
import { useToast } from "./Toast";
import { CoverControl } from "./CoverControl";
import { AiAssistant, type AiDraft } from "./AiAssistant";
import {
  AlignLeft,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  GripVertical,
  Hash,
  Link2,
  ListFilter,
  Mail,
  PanelRightOpen,
  Phone,
  Plus,
  Save,
  Settings2,
  SlidersHorizontal,
  SquareCheck,
  Star,
  ToggleLeft,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS: Record<QuestionType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  dropdown: "Dropdown",
  email: "Email",
  number: "Number",
  phone: "Phone number",
  date: "Date",
  rating: "Rating",
  linear_scale: "Linear scale",
  yes_no: "Yes / No",
};

const ICONS: Record<QuestionType, typeof Type> = {
  short_text: Type,
  long_text: AlignLeft,
  single_choice: CircleDot,
  multiple_choice: SquareCheck,
  dropdown: ListFilter,
  email: Mail,
  number: Hash,
  phone: Phone,
  date: Calendar,
  rating: Star,
  linear_scale: SlidersHorizontal,
  yes_no: ToggleLeft,
};

const OPTION_TYPES = new Set<QuestionType>(["single_choice", "multiple_choice", "dropdown"]);

const PALETTE: { group: string; types: QuestionType[] }[] = [
  { group: "Text", types: ["short_text", "long_text", "email", "number", "phone", "date"] },
  { group: "Choice", types: ["single_choice", "multiple_choice", "dropdown", "yes_no"] },
  { group: "Scale", types: ["rating", "linear_scale"] },
];

type DraftQuestion = Pick<
  Question,
  "type" | "title" | "description" | "required" | "options" | "settings" | "position"
> & { id?: string; key: string };

const toDraft = (q: Question): DraftQuestion => ({
  id: q.id,
  key: q.id,
  type: q.type,
  title: q.title,
  description: q.description,
  required: q.required,
  options: q.options,
  settings: q.settings,
  position: q.position,
});

function QuestionPreview({ q }: { q: DraftQuestion }) {
  if (OPTION_TYPES.has(q.type)) {
    return (
      <div className="mt-4 space-y-1.5">
        {q.options.map((option, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas/40 px-3 py-2 text-[11.5px] text-muted"
          >
            <span
              className={cn(
                "h-3.5 w-3.5 shrink-0 border border-line-strong",
                q.type === "multiple_choice" ? "rounded-[4px]" : "rounded-full"
              )}
            />
            {option || `Option ${i + 1}`}
          </div>
        ))}
        {q.options.length === 0 && (
          <p className="text-[11px] text-faint">No options yet — add some in the inspector.</p>
        )}
      </div>
    );
  }
  if (q.type === "rating") {
    return (
      <div className="mt-4 flex gap-1">
        {Array.from({ length: q.settings.maxRating ?? 5 }, (_, i) => (
          <Star key={i} className="h-5 w-5 text-line-strong" />
        ))}
      </div>
    );
  }
  if (q.type === "linear_scale") {
    const min = q.settings.scaleMin ?? 1;
    const max = q.settings.scaleMax ?? 5;
    return (
      <div className="mt-4">
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((n) => (
            <span
              key={n}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-[11.5px] text-muted"
            >
              {n}
            </span>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-faint">
          <span>{q.settings.minLabel || "Low"}</span>
          <span>{q.settings.maxLabel || "High"}</span>
        </div>
      </div>
    );
  }
  if (q.type === "yes_no") {
    return (
      <div className="mt-4 flex gap-2">
        {["Yes", "No"].map((v) => (
          <span key={v} className="rounded-lg border border-line px-4 py-1.5 text-[11.5px] text-muted">
            {v}
          </span>
        ))}
      </div>
    );
  }
  if (q.type === "long_text") {
    return (
      <div className="mt-4 rounded-lg border border-line bg-canvas/40 px-3 py-6 text-[11.5px] text-faint">
        {q.settings.placeholder || "Long answer…"}
      </div>
    );
  }
  return (
    <div className="mt-4 flex h-9 items-center rounded-lg border border-line bg-canvas/40 px-3 text-[11.5px] text-faint">
      {q.settings.placeholder ||
        (q.type === "email"
          ? "name@example.com"
          : q.type === "phone"
            ? "+1 555 000 1234"
            : q.type === "number"
              ? "0"
              : q.type === "date"
                ? "YYYY-MM-DD"
                : "Short answer…")}
    </div>
  );
}

export function Builder({
  initialForm,
  initialQuestions,
  aiAvailable = false,
  storageAvailable = false,
  questionLimit = 15,
}: {
  questionLimit?: number;
  initialForm: Form;
  initialQuestions: Question[];
  aiAvailable?: boolean;
  storageAvailable?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [questions, setQuestions] = useState<DraftQuestion[]>(initialQuestions.map(toDraft));
  const [selected, setSelected] = useState<string | null>(initialQuestions[0]?.id ?? null);
  const [tab, setTab] = useState<"question" | "form">("question");
  const [status, setStatus] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const [panel, setPanel] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ form, questions });
  const saving = useRef(false);
  const dirty = useRef(false);
  const mounted = useRef(true);

  latest.current = { form, questions };

  const save = useCallback(async () => {
    if (saving.current) {
      dirty.current = true;
      return;
    }
    if (!dirty.current) return;
    saving.current = true;
    dirty.current = false;
    setStatus("saving");
    try {
      const { form: f, questions: qs } = latest.current;
      const r = await fetch(`/api/forms/${f.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: f.title || "Untitled form",
          description: f.description,
          settings: f.settings,
          questions: qs.map((q, i) => ({
            id: q.id,
            type: q.type,
            title: q.title || "Untitled question",
            description: q.description,
            required: q.required,
            options: q.options.filter(Boolean),
            settings: q.settings,
            position: i,
          })),
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not save");
      if (mounted.current) {
        setQuestions((current) =>
          current.map((q, i) => ({ ...q, id: q.id ?? d.questions[i]?.id }))
        );
        setStatus(dirty.current ? "unsaved" : "saved");
      }
    } catch (e) {
      dirty.current = true;
      setStatus("error");
      toast(e instanceof Error ? e.message : "Could not save", "error");
    } finally {
      saving.current = false;
      if (dirty.current && mounted.current) saveTimer.current = setTimeout(save, 1600);
    }
  }, [toast]);

  const mark = () => {
    dirty.current = true;
    setStatus("unsaved");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, 1100);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (dirty.current) void save();
    };
  }, [save]);

  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, []);

  const updateForm = (patch: Partial<Form>) => {
    setForm((x) => ({ ...x, ...patch }));
    mark();
  };
  const updateSettings = (patch: Partial<FormSettings>) => {
    setForm((x) => ({ ...x, settings: { ...x.settings, ...patch } }));
    mark();
  };
  const updateQuestion = (key: string, patch: Partial<DraftQuestion>) => {
    setQuestions((x) => x.map((q) => (q.key === key ? { ...q, ...patch } : q)));
    mark();
  };

  const add = (type: QuestionType) => {
    if (questions.length >= questionLimit) {
      toast(`Question limit reached (${questions.length}/${questionLimit}). See plans.`, "error");
      return;
    }
    const key = crypto.randomUUID();
    const q: DraftQuestion = {
      key,
      type,
      title: `${LABELS[type]} question`,
      description: "",
      required: false,
      options: OPTION_TYPES.has(type) ? ["Option 1", "Option 2"] : [],
      settings:
        type === "rating" ? { maxRating: 5 } : type === "linear_scale" ? { scaleMin: 1, scaleMax: 5 } : {},
      position: questions.length,
    };
    setQuestions((x) => [...x, q]);
    setSelected(key);
    setTab("question");
    setAddOpen(false);
    setPanel(true);
    mark();
    setTimeout(() => document.getElementById(`q-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };

  const remove = (key: string) => {
    setQuestions((x) => x.filter((q) => q.key !== key));
    if (selected === key) setSelected(null);
    mark();
  };

  const duplicate = (key: string) => {
    if (questions.length >= questionLimit) {
      toast(`Question limit reached (${questions.length}/${questionLimit}).`, "error");
      return;
    }
    const index = questions.findIndex((q) => q.key === key);
    const clone = {
      ...questions[index],
      id: undefined,
      key: crypto.randomUUID(),
      options: [...questions[index].options],
      settings: { ...questions[index].settings },
    };
    setQuestions((x) => [...x.slice(0, index + 1), clone, ...x.slice(index + 1)]);
    setSelected(clone.key);
    mark();
  };

  const move = (key: string, dir: number) => {
    setQuestions((x) => {
      const arr = [...x];
      const i = arr.findIndex((q) => q.key === key);
      const n = i + dir;
      if (n < 0 || n >= arr.length) return x;
      [arr[i], arr[n]] = [arr[n], arr[i]];
      return arr;
    });
    mark();
  };

  const publish = async () => {
    setPublishing(true);
    try {
      if (dirty.current) await save();
      if (dirty.current) throw new Error("Save changes before publishing");
      const r = await fetch(`/api/forms/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: form.status === "published" ? "draft" : "published" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setForm(d.form);
      toast(d.form.status === "published" ? "Form published. Share your link." : "Form unpublished");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not publish", "error");
    } finally {
      setPublishing(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(`${location.origin}/f/${form.slug}`);
    toast("Public link copied to clipboard");
  };

  const applyAi = (draft: AiDraft) => {
    setForm((x) => ({ ...x, title: draft.title, description: draft.description }));
    setQuestions(draft.questions.map((q, i) => ({ ...q, key: crypto.randomUUID(), settings: {}, position: i })));
    setSelected(null);
    mark();
  };

  const suggest = async (mode: "wording" | "options" | "description" | "questions" | "redundancy") => {
    try {
      const r = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, title: form.title, questions: questions.map((q) => q.title) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (mode === "wording" && active) updateQuestion(active.key, { title: d.suggestion });
      else if (mode === "options" && active) updateQuestion(active.key, { options: d.options });
      else if (mode === "description") updateForm({ description: d.suggestion });
      else toast(d.suggestion || d.options.join("; "), "info");
    } catch (e) {
      toast(e instanceof Error ? e.message : "AI assistance unavailable", "error");
    }
  };

  const active = questions.find((q) => q.key === selected);
  const used = questions.length;

  return (
    <div className="-mx-4 -my-6 sm:-mx-6 sm:-my-7 lg:-mx-8">
      {/* Top bar */}
      <div className="sticky top-14 z-20 flex min-h-[60px] flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/90 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/dashboard/forms"
            onClick={() => {
              if (dirty.current) void save();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink"
            aria-label="Back to forms"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="hidden h-5 w-px bg-line sm:block" />
          <div className="min-w-0">
            <p className="max-w-[150px] truncate text-[12.5px] font-semibold text-ink sm:max-w-[280px]">
              {form.title || "Untitled form"}
            </p>
            <span
              className={cn(
                "flex items-center gap-1 text-[10px]",
                status === "error" ? "text-danger" : "text-faint"
              )}
            >
              {status === "saving" ? (
                <Save className="h-2.5 w-2.5 animate-pulse" />
              ) : status === "saved" ? (
                <Check className="h-2.5 w-2.5 text-emerald-500" />
              ) : null}
              {status === "saved"
                ? "All changes saved"
                : status === "saving"
                  ? "Saving…"
                  : status === "error"
                    ? "Save failed — retrying"
                    : "Unsaved changes"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <AiAssistant available={aiAvailable} onApply={applyAi} />
          <Badge
            tone={form.status === "published" ? "success" : form.status === "archived" ? "warning" : "neutral"}
            dot
            className="hidden capitalize sm:inline-flex"
          >
            {form.status}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await save();
              router.push(`/dashboard/forms/${form.id}/preview`);
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
          {form.status === "published" && (
            <IconButton label="Copy public link" onClick={copyLink}>
              <Link2 className="h-4 w-4" />
            </IconButton>
          )}
          <Button
            size="sm"
            variant={form.status === "published" ? "outline" : "primary"}
            onClick={publish}
            loading={publishing}
          >
            {form.status === "published" ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Globe2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {form.status === "published" ? "Unpublish" : "Publish"}
            </span>
          </Button>
          <button
            onClick={() => setPanel(!panel)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink lg:hidden"
            aria-label="Toggle inspector"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex min-h-[calc(100vh-116px)]">
        {/* Palette */}
        <aside className="hidden w-[236px] shrink-0 border-r border-line bg-surface xl:block">
          <div className="sticky top-[116px] max-h-[calc(100vh-116px)] overflow-y-auto p-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                Add a question
              </p>
              <Badge tone="neutral" className="tabular-nums">
                {used}/{questionLimit}
              </Badge>
            </div>
            <Progress
              value={used / Math.max(1, questionLimit)}
              tone={used >= questionLimit ? "danger" : "brand"}
              className="mb-4"
            />
            {PALETTE.map((group) => (
              <div key={group.group} className="mb-4">
                <p className="mb-1.5 px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
                  {group.group}
                </p>
                <div className="space-y-0.5">
                  {group.types.map((type) => {
                    const Icon = ICONS[type];
                    return (
                      <button
                        key={type}
                        onClick={() => add(type)}
                        className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[11.5px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-surface text-faint transition-colors group-hover:border-brand/30 group-hover:text-brand">
                          <Icon className="h-3 w-3" />
                        </span>
                        {LABELS[type]}
                        <Plus className="ml-auto h-3 w-3 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="rounded-lg border border-line bg-canvas/60 p-3 text-[10.5px] leading-5 text-muted">
              Drag questions on the canvas to reorder, or use the arrow buttons.
            </div>
          </div>
        </aside>

        {/* Canvas */}
        <div className="min-w-0 flex-1 bg-canvas/70 px-3 py-5 sm:px-6 sm:py-7">
          <div className="mx-auto max-w-[640px]">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-faint">
                Form canvas · {used}/{questionLimit}
              </p>
              <button
                onClick={() => {
                  setTab("form");
                  setPanel(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-strong hover:underline dark:text-brand"
              >
                <Settings2 className="h-3 w-3" /> Form settings
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
              <div className="h-1 bg-brand" />
              <div className="p-5 sm:p-7">
                <Label htmlFor="form-title">Form title</Label>
                <input
                  id="form-title"
                  value={form.title}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  placeholder="Untitled form"
                  className="w-full border-0 bg-transparent p-0 text-[22px] font-semibold tracking-[-0.025em] text-ink placeholder:text-faint focus:outline-none"
                />
                <textarea
                  value={form.description}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  placeholder="Add a description (optional)"
                  rows={2}
                  className="mt-1.5 w-full resize-none border-0 bg-transparent p-0 text-[12.5px] leading-6 text-muted placeholder:text-faint focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 space-y-2.5">
              {questions.map((q, index) => {
                const Icon = ICONS[q.type];
                const isSelected = selected === q.key;
                return (
                  <div
                    key={q.key}
                    id={`q-${q.key}`}
                    draggable
                    onDragStart={(e) => {
                      setDrag(q.key);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag && drag !== q.key) {
                        const arr = [...questions];
                        const from = arr.findIndex((x) => x.key === drag);
                        const to = arr.findIndex((x) => x.key === q.key);
                        arr.splice(to, 0, arr.splice(from, 1)[0]);
                        setQuestions(arr);
                        mark();
                      }
                      setDrag(null);
                    }}
                    onDragEnd={() => setDrag(null)}
                    onClick={() => {
                      setSelected(q.key);
                      setTab("question");
                      setPanel(true);
                    }}
                    className={cn(
                      "group cursor-pointer rounded-xl border bg-surface p-4 shadow-xs transition-all sm:p-5",
                      isSelected
                        ? "border-brand/50 ring-2 ring-brand/10"
                        : "border-line hover:border-line-strong",
                      drag === q.key && "opacity-40"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <GripVertical className="mt-1 h-4 w-4 shrink-0 cursor-grab text-faint/60" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="font-mono text-[9.5px] text-faint">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <Badge tone="neutral" className="gap-1">
                              <Icon className="h-2.5 w-2.5" />
                              {LABELS[q.type]}
                            </Badge>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <IconButton
                              label="Move up"
                              className="h-6 w-6"
                              disabled={index === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                move(q.key, -1);
                              }}
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </IconButton>
                            <IconButton
                              label="Move down"
                              className="h-6 w-6"
                              disabled={index === questions.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                move(q.key, 1);
                              }}
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </IconButton>
                            <IconButton
                              label="Duplicate question"
                              className="h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation();
                                duplicate(q.key);
                              }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </IconButton>
                            <IconButton
                              label="Delete question"
                              className="h-6 w-6 hover:text-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                remove(q.key);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </IconButton>
                          </div>
                        </div>
                        <p className="mt-2 text-[13px] font-medium text-ink">
                          {q.title || "Untitled question"}
                          {q.required && <span className="ml-1 text-danger">*</span>}
                        </p>
                        {q.description && (
                          <p className="mt-0.5 text-[11px] leading-5 text-muted">{q.description}</p>
                        )}
                        <QuestionPreview q={q} />
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                onClick={() => setAddOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-surface/60 py-4 text-[12px] font-medium text-muted transition-colors hover:border-brand/40 hover:text-brand-strong"
              >
                <Plus className="h-3.5 w-3.5" /> Add question
              </button>
            </div>

            <p className="mt-5 text-center font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
              FormBox · autosave on
            </p>
          </div>
        </div>

        {/* Inspector */}
        <aside
          className={cn(
            "w-full shrink-0 border-line bg-surface lg:static lg:block lg:w-[320px] lg:border-l",
            panel
              ? "fixed inset-x-0 bottom-0 top-14 z-40 overflow-y-auto border-t shadow-lg lg:shadow-none"
              : "hidden"
          )}
        >
          <div className="sticky top-0 z-10 flex items-center border-b border-line bg-surface">
            <button
              onClick={() => setTab("question")}
              className={cn(
                "flex-1 border-b-2 py-3 text-[11px] font-semibold transition-colors",
                tab === "question"
                  ? "border-brand text-brand-strong dark:text-brand"
                  : "border-transparent text-faint hover:text-ink"
              )}
            >
              Question
            </button>
            <button
              onClick={() => setTab("form")}
              className={cn(
                "flex-1 border-b-2 py-3 text-[11px] font-semibold transition-colors",
                tab === "form"
                  ? "border-brand text-brand-strong dark:text-brand"
                  : "border-transparent text-faint hover:text-ink"
              )}
            >
              Form
            </button>
            <button
              onClick={() => setPanel(false)}
              className="px-3 text-muted lg:hidden"
              aria-label="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 p-4">
            {tab === "form" ? (
              <>
                <div>
                  <h3 className="text-[12.5px] font-semibold text-ink">Cover image</h3>
                  <p className="mb-2 text-[10.5px] text-faint">Shown above the form title.</p>
                  <CoverControl
                    formId={form.id}
                    hasCover={Boolean(form.coverKey)}
                    available={storageAvailable}
                    onChange={(present) => setForm((x) => ({ ...x, coverKey: present ? "uploaded" : null }))}
                  />
                </div>
                <div className="border-t border-line pt-4">
                  <h3 className="text-[12.5px] font-semibold text-ink">Submission settings</h3>
                </div>
                <div>
                  <Label htmlFor="submit-text">Submit button text</Label>
                  <Input
                    id="submit-text"
                    value={form.settings.submitButtonText}
                    onChange={(e) => updateSettings({ submitButtonText: e.target.value })}
                  />
                </div>
                {aiAvailable && (
                  <button
                    onClick={() => suggest("description")}
                    className="text-[10.5px] font-medium text-brand-strong hover:underline dark:text-brand"
                  >
                    ✳ Suggest a description
                  </button>
                )}
                <div>
                  <Label htmlFor="confirmation">Confirmation message</Label>
                  <Textarea
                    id="confirmation"
                    value={form.settings.confirmationMessage}
                    onChange={(e) => updateSettings({ confirmationMessage: e.target.value })}
                    className="min-h-[76px]"
                  />
                </div>
                <div className="space-y-2 border-t border-line pt-3">
                  <Switch
                    label="Collect email address"
                    description="Ask respondents for their email"
                    checked={form.settings.collectEmail}
                    onChange={(v) => updateSettings({ collectEmail: v })}
                  />
                  <Switch
                    label="Allow multiple submissions"
                    description="Let the same person respond again"
                    checked={form.settings.allowMultipleSubmissions}
                    onChange={(v) => updateSettings({ allowMultipleSubmissions: v })}
                  />
                  <Switch
                    label="Close form to submissions"
                    description="Temporarily stop collecting responses"
                    checked={form.settings.closed}
                    onChange={(v) => updateSettings({ closed: v })}
                  />
                </div>
                <div>
                  <Label htmlFor="response-limit" hint="Optional">Response limit</Label>
                  <Input
                    id="response-limit"
                    type="number"
                    min={1}
                    placeholder="No limit"
                    value={form.settings.responseLimit ?? ""}
                    onChange={(e) =>
                      updateSettings({ responseLimit: e.target.value ? Number(e.target.value) : null })
                    }
                  />
                  <p className="mt-1 text-[10.5px] text-faint">
                    Leave blank for no form-specific limit. Account plan limits still apply.
                  </p>
                </div>
              </>
            ) : active ? (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-[12.5px] font-semibold text-ink">Edit question</h3>
                  <div className="flex items-center gap-0.5">
                    <IconButton label="Duplicate" className="h-6 w-6" onClick={() => duplicate(active.key)}>
                      <Copy className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Delete"
                      className="h-6 w-6 hover:text-danger"
                      onClick={() => remove(active.key)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
                <div>
                  <Label htmlFor="q-type">Question type</Label>
                  <Select
                    id="q-type"
                    value={active.type}
                    onChange={(e) => {
                      const type = e.target.value as QuestionType;
                      updateQuestion(active.key, {
                        type,
                        options: OPTION_TYPES.has(type)
                          ? active.options.length
                            ? active.options
                            : ["Option 1", "Option 2"]
                          : [],
                      });
                    }}
                  >
                    {questionTypeEnum.map((type) => (
                      <option key={type} value={type}>{LABELS[type]}</option>
                    ))}
                  </Select>
                </div>
                {aiAvailable && (
                  <div className="flex gap-3 text-[10.5px]">
                    <button onClick={() => suggest("wording")} className="font-medium text-brand-strong hover:underline dark:text-brand">
                      ✳ Improve wording
                    </button>
                    <button onClick={() => suggest("redundancy")} className="font-medium text-brand-strong hover:underline dark:text-brand">
                      Check redundancy
                    </button>
                  </div>
                )}
                <div>
                  <Label htmlFor="q-title">Question title</Label>
                  <Input
                    id="q-title"
                    value={active.title}
                    onChange={(e) => updateQuestion(active.key, { title: e.target.value })}
                    placeholder="What would you like to ask?"
                  />
                </div>
                <div>
                  <Label htmlFor="q-desc">Description</Label>
                  <Textarea
                    id="q-desc"
                    value={active.description}
                    onChange={(e) => updateQuestion(active.key, { description: e.target.value })}
                    placeholder="Add helpful context (optional)"
                    className="min-h-[68px]"
                  />
                </div>
                {["short_text", "long_text", "email", "number", "phone"].includes(active.type) && (
                  <div>
                    <Label htmlFor="q-placeholder">Placeholder</Label>
                    <Input
                      id="q-placeholder"
                      value={active.settings.placeholder ?? ""}
                      onChange={(e) =>
                        updateQuestion(active.key, {
                          settings: { ...active.settings, placeholder: e.target.value },
                        })
                      }
                      placeholder="Your answer…"
                    />
                  </div>
                )}
                {["short_text", "long_text", "email", "number", "phone", "date", "single_choice", "dropdown", "yes_no"].includes(active.type) && (
                  <div>
                    <Label htmlFor="q-default" hint="Optional">Default value</Label>
                    {["single_choice", "dropdown"].includes(active.type) ? (
                      <Select
                        id="q-default"
                        value={active.settings.defaultValue ?? ""}
                        onChange={(e) =>
                          updateQuestion(active.key, {
                            settings: { ...active.settings, defaultValue: e.target.value },
                          })
                        }
                      >
                        <option value="">No default</option>
                        {active.options.map((option, i) => (
                          <option key={i} value={option}>{option}</option>
                        ))}
                      </Select>
                    ) : active.type === "yes_no" ? (
                      <Select
                        id="q-default"
                        value={active.settings.defaultValue ?? ""}
                        onChange={(e) =>
                          updateQuestion(active.key, {
                            settings: { ...active.settings, defaultValue: e.target.value },
                          })
                        }
                      >
                        <option value="">No default</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </Select>
                    ) : (
                      <Input
                        id="q-default"
                        type={active.type === "date" ? "date" : active.type === "number" ? "number" : "text"}
                        value={active.settings.defaultValue ?? ""}
                        onChange={(e) =>
                          updateQuestion(active.key, {
                            settings: { ...active.settings, defaultValue: e.target.value },
                          })
                        }
                        placeholder="Leave blank for none"
                      />
                    )}
                  </div>
                )}
                {OPTION_TYPES.has(active.type) && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <Label className="mb-0">Options</Label>
                      {aiAvailable && (
                        <button
                          onClick={() => suggest("options")}
                          className="text-[10.5px] font-medium text-brand-strong hover:underline dark:text-brand"
                        >
                          ✳ Suggest
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {active.options.map((option, i) => (
                        <div key={i} className="flex gap-1">
                          <Input
                            value={option}
                            onChange={(e) =>
                              updateQuestion(active.key, {
                                options: active.options.map((v, j) => (j === i ? e.target.value : v)),
                              })
                            }
                            placeholder={`Option ${i + 1}`}
                          />
                          <IconButton
                            label="Remove option"
                            className="h-9 w-8 shrink-0 hover:text-danger"
                            onClick={() =>
                              updateQuestion(active.key, {
                                options: active.options.filter((_, j) => j !== i),
                              })
                            }
                          >
                            <X className="h-3.5 w-3.5" />
                          </IconButton>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() =>
                        updateQuestion(active.key, {
                          options: [...active.options, `Option ${active.options.length + 1}`],
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-strong hover:underline dark:text-brand"
                    >
                      <Plus className="h-3 w-3" /> Add option
                    </button>
                  </div>
                )}
                {active.type === "rating" && (
                  <div>
                    <Label htmlFor="q-max">Maximum rating</Label>
                    <Select
                      id="q-max"
                      value={active.settings.maxRating ?? 5}
                      onChange={(e) =>
                        updateQuestion(active.key, {
                          settings: { ...active.settings, maxRating: Number(e.target.value) },
                        })
                      }
                    >
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n} stars</option>
                      ))}
                    </Select>
                  </div>
                )}
                {active.type === "linear_scale" && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="q-min">Minimum</Label>
                        <Input
                          id="q-min"
                          type="number"
                          min={1}
                          max={9}
                          value={active.settings.scaleMin ?? 1}
                          onChange={(e) =>
                            updateQuestion(active.key, {
                              settings: { ...active.settings, scaleMin: Number(e.target.value) },
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="q-scale-max">Maximum</Label>
                        <Input
                          id="q-scale-max"
                          type="number"
                          min={2}
                          max={10}
                          value={active.settings.scaleMax ?? 5}
                          onChange={(e) =>
                            updateQuestion(active.key, {
                              settings: { ...active.settings, scaleMax: Number(e.target.value) },
                            })
                          }
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="q-min-label">Low label</Label>
                      <Input
                        id="q-min-label"
                        value={active.settings.minLabel ?? ""}
                        onChange={(e) =>
                          updateQuestion(active.key, {
                            settings: { ...active.settings, minLabel: e.target.value },
                          })
                        }
                        placeholder="Not likely"
                      />
                    </div>
                    <div>
                      <Label htmlFor="q-max-label">High label</Label>
                      <Input
                        id="q-max-label"
                        value={active.settings.maxLabel ?? ""}
                        onChange={(e) =>
                          updateQuestion(active.key, {
                            settings: { ...active.settings, maxLabel: e.target.value },
                          })
                        }
                        placeholder="Very likely"
                      />
                    </div>
                  </>
                )}
                <div className="border-t border-line pt-3">
                  <Switch
                    label="Required question"
                    description="Respondents must answer before submitting"
                    checked={active.required}
                    onChange={(v) => updateQuestion(active.key, { required: v })}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="text-[12px] leading-6 text-muted">
                  Select a question on the canvas to edit it, or add a new one.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {questionTypeEnum.map((type) => {
                    const Icon = ICONS[type];
                    return (
                      <button
                        key={type}
                        onClick={() => add(type)}
                        className="flex items-center gap-1.5 rounded-lg border border-line px-2 py-2 text-left text-[10.5px] font-medium text-muted transition-colors hover:border-brand/40 hover:text-brand-strong"
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="truncate">{LABELS[type]}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {form.status === "published" && (
              <Alert tone="success" className="mt-2">
                This form is live at{" "}
                <Link href={`/f/${form.slug}`} target="_blank" className="font-medium underline underline-offset-2">
                  /f/{form.slug}
                </Link>
              </Alert>
            )}
            {form.status !== "published" && questions.length === 0 && (
              <Alert tone="info" className="mt-2">
                Add at least one question before publishing.
              </Alert>
            )}
          </div>
        </aside>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a question"
        description={`${used} of ${questionLimit} questions used`}
        size="lg"
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {questionTypeEnum.map((type) => {
            const Icon = ICONS[type];
            return (
              <button
                key={type}
                onClick={() => add(type)}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-brand/40 hover:bg-subtle/50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="text-[12.5px] font-medium text-ink">{LABELS[type]}</span>
                <Plus className="ml-auto h-3.5 w-3.5 text-faint" />
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
