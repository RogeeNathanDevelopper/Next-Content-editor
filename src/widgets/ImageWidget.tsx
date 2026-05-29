"use client";

import React, { useRef, useState } from "react";
import { useEditable } from "../hooks";
import type { EditableWrapperProps } from "../types";
import { parseImageValue, serializeImageValue, type ImageMeta } from "./imageMeta";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { EditDialog } from "./EditDialog";

export function ImageWidget({ id, children, originalText }: EditableWrapperProps) {
  const { changes, updateContent, removeChange } = useEditable();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ImageMeta>({ src: "" });
  const fileRef = useRef<HTMLInputElement>(null);

  if (!React.isValidElement(children)) return <>{children}</>;

  const imgProps = children.props as React.ImgHTMLAttributes<HTMLImageElement>;
  const fallbackSrc = (imgProps.src as string) ?? originalText;
  const stored = changes.get(id)?.newValue;
  const current = parseImageValue(stored ?? "", fallbackSrc);
  const isDirty = changes.has(id);

  function openModal() {
    setDraft({ src: current.src, alt: current.alt ?? (imgProps.alt as string) ?? "", title: current.title ?? "" });
    setOpen(true);
  }

  function confirm() {
    updateContent(id, originalText, serializeImageValue(draft));
    setOpen(false);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Read as a data URL (base64) so the image persists across reload/publish,
    // unlike an object URL (blob:) which dies when the page reloads.
    const reader = new FileReader();
    reader.onload = () => setDraft((d) => ({ ...d, src: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...imgProps}
        src={current.src}
        alt={current.alt ?? imgProps.alt ?? ""}
        title={current.title}
        data-editable-id={id}
        data-editable-widget="image"
        onClick={openModal}
      />

      <EditDialog
        open={open}
        onOpenChange={setOpen}
        title="Modifier l'image"
        footer={
          <>
            {isDirty && <Button variant="ghost" size="sm" onClick={() => { removeChange(id); setOpen(false); }}>↺ Réinitialiser</Button>}
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
            <Button size="sm" onClick={confirm} disabled={!draft.src}>✓ Appliquer</Button>
          </>
        }
      >
        <div className="flex justify-center">
          {draft.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={draft.src} alt="Aperçu" className="max-h-36 max-w-full rounded-md border" />
          ) : (
            <div className="flex h-24 w-full items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">
              Aucune image
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`img-src-${id}`}>Source (URL)</Label>
          <div className="flex gap-2">
            <Input id={`img-src-${id}`} autoFocus value={draft.src} placeholder="https://..." onChange={(e) => setDraft((d) => ({ ...d, src: e.target.value }))} />
            <Button type="button" variant="outline" size="icon" onClick={() => fileRef.current?.click()} title="Téléverser">📁</Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`img-alt-${id}`}>Texte alternatif (alt)</Label>
          <Input id={`img-alt-${id}`} value={draft.alt ?? ""} placeholder="Description (accessibilité, SEO)" onChange={(e) => setDraft((d) => ({ ...d, alt: e.target.value }))} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`img-title-${id}`}>Titre (title)</Label>
          <Input id={`img-title-${id}`} value={draft.title ?? ""} placeholder="Infobulle au survol" onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
        </div>

        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
      </EditDialog>
    </>
  );
}
