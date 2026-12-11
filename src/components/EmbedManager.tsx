"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Form } from "@/db/schema";
import { Badge, Button, ButtonLink, Input, Label, PageHeader, Panel, Select } from "./ui";
import { useToast } from "./Toast";
import { ArrowLeft, Check, Clipboard, Code2, ExternalLink, Globe2, LayoutTemplate } from "lucide-react";

export function EmbedManager({ form, origin }: { form: Form; origin: string }) {
  const { toast } = useToast();
  const [height, setHeight] = useState("720");
  const [radius, setRadius] = useState("12");
  const [width, setWidth] = useState("100%");
  const [copied, setCopied] = useState(false);

  const url = `${origin}/f/${form.slug}?embed=1`;
  const snippet = useMemo(
    () => `<iframe\n  src="${url}"\n  title="${form.title.replaceAll('"', "&quot;")}"\n  width="${width}"\n  height="${height}"\n  style="border:0;border-radius:${radius}px;max-width:100%"\n  loading="lazy"\n  allow="clipboard-write"\n></iframe>`,
    [form.title, height, radius, url, width]
  );

  async function copy() {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    toast("Embed code copied");
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/dashboard/forms/${form.id}/builder`} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to builder
        </Link>
        <PageHeader
          className="mt-3"
          eyebrow={`Forms / ${form.title}`}
          title="Embed"
          description="Place this form on any website with a responsive iframe."
          actions={
            <>
              <ButtonLink href={`/f/${form.slug}`} target="_blank" variant="outline"><ExternalLink className="h-4 w-4" /> Open form</ButtonLink>
              <ButtonLink href={`/dashboard/forms/${form.id}/integrations`} variant="outline">Integrations</ButtonLink>
            </>
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr] xl:items-start">
        <Panel title="Embed code" description="Paste this where the form should appear.">
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-[110px]"><Label htmlFor="embed-width">Width</Label><Input id="embed-width" value={width} onChange={(event) => setWidth(event.target.value)} /></div>
            <div className="w-[110px]"><Label htmlFor="embed-height">Height</Label><Input id="embed-height" value={height} onChange={(event) => setHeight(event.target.value)} /></div>
            <div className="w-[120px]"><Label htmlFor="embed-radius">Corner radius</Label><Select id="embed-radius" value={radius} onChange={(event) => setRadius(event.target.value)}><option value="0">None</option><option value="8">8 px</option><option value="12">12 px</option><option value="16">16 px</option><option value="24">24 px</option></Select></div>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-canvas p-3.5 font-mono text-[10.5px] leading-5 text-ink">{snippet}</pre>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={copy}>{copied ? <Check className="h-4 w-4" /> : <Clipboard className="h-4 w-4" />} {copied ? "Copied" : "Copy embed code"}</Button>
            <Button variant="outline" onClick={() => window.open(url, "_blank")}><ExternalLink className="h-4 w-4" /> Preview embed</Button>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Preview" description="Embedded forms hide the page background and padding.">
            <div className="overflow-hidden rounded-xl border border-line bg-canvas">
              <iframe src={url} title={`${form.title} preview`} className="h-[420px] w-full border-0" loading="lazy" />
            </div>
          </Panel>
          <Panel title="Direct link" description="Share the standalone form.">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas p-2.5">
              <Globe2 className="h-3.5 w-3.5 shrink-0 text-faint" />
              <code className="min-w-0 flex-1 truncate text-[10.5px] text-muted">{origin}/f/{form.slug}</code>
              <Button size="xs" variant="ghost" onClick={() => { void navigator.clipboard.writeText(`${origin}/f/${form.slug}`); toast("Link copied"); }}>Copy</Button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-[10.5px] text-faint"><Code2 className="h-3.5 w-3.5" /> The iframe uses <code className="font-mono">?embed=1</code> for a compact layout.</div>
          </Panel>
          <Panel title="Best practices" description="A few details for a polished embed.">
            <ul className="space-y-2 text-[11.5px] leading-5 text-muted">
              <li className="flex gap-2"><LayoutTemplate className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" /> Use at least 640 px of width for multi-column layouts.</li>
              <li className="flex gap-2"><Badge tone="neutral">Tip</Badge> Increase the height when a form has many questions.</li>
              <li className="flex gap-2"><Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" /> The iframe inherits the form&apos;s own theme, not the host page.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
