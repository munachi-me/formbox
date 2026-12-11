"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "./ui";
import { useToast } from "./Toast";

export function CoverControl({
  formId,
  hasCover,
  onChange,
  available,
}: {
  formId: string;
  hasCover: boolean;
  onChange: (present: boolean) => void;
  available: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  async function upload(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024) {
      toast("Choose a PNG, JPEG or WebP image under 4 MB", "error");
      return;
    }
    setBusy(true);
    try {
      const data = new FormData();
      data.append("file", file);
      const r = await fetch(`/api/forms/${formId}/cover`, { method: "POST", body: data });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      onChange(true);
      setVersion((x) => x + 1);
      toast("Cover image saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const r = await fetch(`/api/forms/${formId}/cover`, { method: "DELETE" });
      if (!r.ok) throw new Error("Could not remove image");
      onChange(false);
      toast("Cover removed");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not remove image", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {hasCover ? (
        <div className="group relative overflow-hidden rounded-lg border border-line">
          <Image
            src={`/api/forms/${formId}/cover?v=${version}`}
            alt="Current form cover"
            width={500}
            height={150}
            unoptimized
            className="h-24 w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
            <Button type="button" size="xs" variant="secondary" onClick={() => input.current?.click()}>
              Replace
            </Button>
            <Button type="button" size="xs" variant="danger" onClick={remove} loading={busy}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={!available || busy}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-canvas/40 py-5 text-[11px] text-muted transition-colors hover:border-brand/40 hover:text-brand-strong disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" />
          Upload a cover image
          <span className="text-[10px] text-faint">PNG, JPEG or WebP · 4 MB max</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        className="sr-only"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => upload(e.target.files?.[0])}
        aria-label="Choose cover image"
      />
      {!hasCover && available && (
        <p className="mt-1.5 text-[10px] text-faint">Private by default · shown only on published forms.</p>
      )}
      {!available && (
        <p className="mt-1.5 text-[10.5px] text-warning">Object storage is not configured.</p>
      )}
    </div>
  );
}
