"use client";

import { createPortal } from "react-dom";
import React, { useEffect, useState } from "react";
import { useEditable } from "../hooks";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";
import { Popover, PopoverTrigger, PopoverContent } from "../components/ui/popover";
import {
  styleKey,
  parseBlockStyle,
  serializeBlockStyle,
  nearestSizeClass,
  TW_SIZE_SCALE,
  TW_RADIUS_STEPS,
  parseRadiusPx,
  serializeRadiusPx,
  parseRadiusTw,
  serializeRadiusTw,
  type BlockStyle,
} from "./blockStyle";
import { createSubBlock, unwrapEditableId } from "./selection";
import { ColorPicker } from "../components/ColorPicker";
import { CornerRadius } from "../components/CornerRadius";
import { tokenToHex } from "../lib/tailwindColors";

const FORMATS = [
  { key: "bold", label: "B", className: "font-bold", title: "Gras" },
  { key: "italic", label: "I", className: "italic", title: "Italique" },
  { key: "underline", label: "U", className: "underline", title: "Souligné" },
] as const;

const PRESETS = [
  "#111827", "#ef4444", "#f97316", "#f59e0b",
  "#22c55e", "#10b981", "#06b6d4", "#3b82f6",
  "#6366f1", "#8b5cf6", "#ec4899", "#64748b",
  "#ffffff",
];

interface Props {
  id: string; // parent block id
  top: number;
  left: number;
  baseFontSize: string;
  baseColor: string;
}

// Background can be transparent (rgba alpha 0) — treat that as "no background"
// and fall back to white, so the swatch shows the element's real fill state.
function bgToHex(rgb: string): string {
  const m = rgb.match(/[\d.]+/g);
  if (!m || m.length < 3) return "#ffffff";
  const alpha = m.length >= 4 ? parseFloat(m[3]) : 1;
  if (alpha === 0) return "#ffffff";
  return "#" + m.slice(0, 3).map((n) => parseInt(n, 10).toString(16).padStart(2, "0")).join("");
}

function rgbToHex(rgb: string): string {
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return "#000000";
  return "#" + m.slice(0, 3).map((n) => parseInt(n, 10).toString(16).padStart(2, "0")).join("");
}

interface Target {
  id: string;
  isSub: boolean;
  baseFontSize: string;
  baseColor: string;
  baseBackground: string;
  isButton: boolean;
  hasSelection: boolean;
  el: HTMLElement | null;
}

// Resolve the innermost editable element under the current selection, but only
// when that selection lives inside THIS editor (data-editing === parent id).
function resolveTarget(parentId: string, fallback: { fontSize: string; color: string }): Target | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  let el: HTMLElement | null =
    sel.anchorNode && sel.anchorNode.nodeType === Node.TEXT_NODE
      ? sel.anchorNode.parentElement
      : (sel.anchorNode as HTMLElement | null);
  let firstWithId: HTMLElement | null = null;
  let reachedRoot = false;
  while (el) {
    if (el.hasAttribute?.("data-editable-id") && !firstWithId) firstWithId = el;
    if (el.getAttribute?.("data-editing") === "true") {
      if (el.getAttribute("data-editable-id") !== parentId) return null; // another editor
      reachedRoot = true;
      break;
    }
    el = el.parentElement;
  }
  if (!reachedRoot) return null;
  const targetEl = firstWithId ?? null;
  const targetId = targetEl?.getAttribute("data-editable-id") ?? parentId;
  const cs = targetEl ? getComputedStyle(targetEl) : null;
  return {
    id: targetId,
    isSub: targetId !== parentId,
    baseFontSize: cs ? cs.fontSize : fallback.fontSize,
    baseColor: cs ? rgbToHex(cs.color) : fallback.color,
    baseBackground: cs ? bgToHex(cs.backgroundColor) : "#ffffff",
    isButton: targetEl?.tagName === "BUTTON",
    hasSelection: !sel.isCollapsed,
    el: targetEl,
  };
}

export function BlockFormatBar({ id, top, left, baseFontSize, baseColor }: Props) {
  const { changes, updateContent, removeChange, config } = useEditable();
  // styleMode "tailwind" : on édite des classes utilitaires au lieu de CSS brut.
  // "both" (et l'absence) retombent sur le chemin CSS (combinaison à faire — v1).
  const tw = config.styleMode === "tailwind";
  const [target, setTarget] = useState<Target>({
    id, isSub: false, baseFontSize, baseColor, baseBackground: "#ffffff",
    isButton: false, hasSelection: false, el: null,
  });
  // Track which (sub-)block the selection points at + mark it as active so the
  // user always sees exactly which block (parent or sub) is being edited.
  useEffect(() => {
    let activeEl: HTMLElement | null = null;
    const mark = (el: HTMLElement | null) => {
      if (el === activeEl) return;
      activeEl?.removeAttribute("data-editable-active");
      el?.setAttribute("data-editable-active", "true");
      activeEl = el;
    };
    const onSel = () => {
      const t = resolveTarget(id, { fontSize: baseFontSize, color: baseColor });
      if (!t) return;
      setTarget(t);
      mark(t.el);
    };
    onSel();
    document.addEventListener("selectionchange", onSel);
    return () => {
      document.removeEventListener("selectionchange", onSel);
      mark(null);
    };
  }, [id, baseFontSize, baseColor]);

  const tId = target.id;
  const style = parseBlockStyle(changes.get(styleKey(tId))?.newValue);
  const fontSize = style.fontSize ?? target.baseFontSize;
  const color = style.color ?? target.baseColor;
  const background = style.background ?? target.baseBackground;
  const radius = style.borderRadius ?? "";
  const isStyled = changes.has(styleKey(tId));
  const sizePx = parseInt(fontSize, 10) || 16;

  // ── Valeurs dérivées spécifiques au mode tailwind ──
  // Index courant dans l'échelle : depuis la classe stockée, sinon depuis la
  // taille calculée de l'élément (token le plus proche).
  const twSizeCls = style.size ?? nearestSizeClass(sizePx);
  const twSizeIdx = Math.max(0, TW_SIZE_SCALE.findIndex((s) => s.cls === twSizeCls));
  const setTwSize = (idx: number) =>
    setStyle({ size: TW_SIZE_SCALE[Math.min(TW_SIZE_SCALE.length - 1, Math.max(0, idx))].cls });
  // Token couleur courant (sans préfixe) + hex d'aperçu via la palette complète.
  const twTextToken = style.textColor?.replace(/^text-/, "");
  const twBgToken = style.bg?.replace(/^bg-/, "");
  const twTextHex = tokenToHex(twTextToken) ?? target.baseColor;
  const twBgHex = tokenToHex(twBgToken) ?? target.baseBackground;

  const setStyle = (patch: Partial<BlockStyle>) =>
    updateContent(styleKey(tId), "", serializeBlockStyle({ ...style, ...patch }));

  const keep = (fn: () => void) => (e: React.MouseEvent) => { e.preventDefault(); fn(); };

  function createLink() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      window.alert("Sélectionne d'abord le texte à transformer en lien.");
      return;
    }
    const saved = sel.getRangeAt(0).cloneRange();
    let url = window.prompt("URL du lien :", "https://");
    sel.removeAllRanges();
    sel.addRange(saved);
    if (!url) return;
    if (!/^(https?:|mailto:|tel:|\/|#)/.test(url)) url = "https://" + url;
    document.execCommand("createLink", false, url);
  }

  function makeSubBlock() {
    const sub = createSubBlock(id);
    if (!sub) window.alert("Sélectionne d'abord le texte à transformer en sous-bloc.");
  }

  function deleteSubBlock() {
    unwrapEditableId(tId);
    removeChange(styleKey(tId));
    setTarget((t) => ({ ...t, id, isSub: false }));
  }

  return createPortal(
    <div
      className="cen-scope cen-format-bar flex items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
      style={{ position: "absolute", top, left, zIndex: 9600, userSelect: "none" }}
    >
      {/* Inline format = block-level style flag on the active (sub-)block.
          Active state reflects the block; clicking again removes it (toggle). */}
      {FORMATS.map((f) => {
        const active = !!style[f.key];
        return (
          <Button
            key={f.key}
            variant={active ? "secondary" : "ghost"}
            size="icon-sm"
            className={`${f.className} ${active ? "ring-1 ring-ring" : ""}`}
            title={active ? `Enlever : ${f.title}` : f.title}
            aria-pressed={active}
            onMouseDown={keep(() => setStyle({ [f.key]: !style[f.key] }))}
          >
            {f.label}
          </Button>
        );
      })}
      <Button variant="ghost" size="icon-sm" onMouseDown={keep(createLink)} title="Insérer un lien">🔗</Button>

      <Separator orientation="vertical" className="mx-1 h-5" />

      {/* Target indicator */}
      {target.isSub && (
        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary" title={tId}>sous-bloc</span>
      )}

      {/* Font size (applies to current target). En tailwind mode : échelle text-*. */}
      {tw ? (
        <>
          <Button variant="ghost" size="icon-sm" onMouseDown={keep(() => setTwSize(twSizeIdx - 1))} title="Réduire">A−</Button>
          <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">{twSizeCls.replace("text-", "")}</span>
          <Button variant="ghost" size="icon-sm" onMouseDown={keep(() => setTwSize(twSizeIdx + 1))} title="Agrandir">A+</Button>
        </>
      ) : (
        <>
          <Button variant="ghost" size="icon-sm" onMouseDown={keep(() => setStyle({ fontSize: `${Math.max(8, sizePx - 1)}px` }))} title="Réduire">A−</Button>
          <span className="w-9 text-center text-xs tabular-nums text-muted-foreground">{sizePx}px</span>
          <Button variant="ghost" size="icon-sm" onMouseDown={keep(() => setStyle({ fontSize: `${sizePx + 1}px` }))} title="Agrandir">A+</Button>
        </>
      )}

      <Separator orientation="vertical" className="mx-1 h-5" />

      {/* Font color */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-sm" title="Couleur du texte" onMouseDown={(e) => e.preventDefault()}>
            <span className="flex h-4 w-4 items-center justify-center rounded-sm border text-[10px] font-bold" style={{ color: tw ? twTextHex : color }}>A</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-56 space-y-3" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Couleur {target.isSub ? "du sous-bloc" : "du texte"}</span>
            {isStyled && <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => removeChange(styleKey(tId))}>↺</Button>}
          </div>
          {tw ? (
            <ColorPicker value={twTextToken} onChange={(t) => setStyle({ textColor: `text-${t}` })} />
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 shrink-0 rounded-md border" style={{ background: color }} />
                <Input value={color} onChange={(e) => setStyle({ color: e.target.value })} className="h-8 font-mono text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px] text-muted-foreground">Palette</Label>
                <div className="flex flex-wrap gap-2 rounded-md border bg-muted/40 p-2">
                  {PRESETS.map((c) => (
                    <button key={c} type="button" title={c} onClick={() => setStyle({ color: c })}
                      className="h-6 w-6 rounded-full border transition-transform hover:scale-110"
                      style={{ background: c }} />
                  ))}
                </div>
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>

      {/* Background + border radius — buttons and sub-blocks */}
      {(target.isButton || target.isSub) && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon-sm" title="Fond & bordure" onMouseDown={(e) => e.preventDefault()}>
              <span className="h-4 w-4 border" style={{ background: tw ? twBgHex : background, borderRadius: radius || "3px" }} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-60 space-y-3" onOpenAutoFocus={(e) => e.preventDefault()}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Fond & bordure</span>
              {tw
                ? (style.bg || style.radius) && (
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => setStyle({ bg: undefined, radius: undefined })}>↺</Button>
                  )
                : (style.background || style.borderRadius) && (
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => setStyle({ background: undefined, borderRadius: undefined })}>↺</Button>
                  )}
            </div>

            {tw ? (
              <>
                {/* Background (classes bg-*) */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">Fond</Label>
                  <ColorPicker value={twBgToken} onChange={(t) => setStyle({ bg: `bg-${t}` })} />
                </div>

                {/* Border radius (classes rounded-* / rounded-<coin>-*) */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">Arrondi des angles</Label>
                  <CornerRadius
                    corners={parseRadiusTw(style.radius)}
                    onChange={(c) => setStyle({ radius: serializeRadiusTw(c) })}
                    options={TW_RADIUS_STEPS.map((s, i) => ({ value: i, label: s.label, px: s.px }))}
                  />
                </div>
              </>
            ) : (
              <>
                {/* Background */}
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 shrink-0 rounded-md border" style={{ background }} />
                  <Input value={background} onChange={(e) => setStyle({ background: e.target.value })} className="h-8 font-mono text-xs" />
                </div>
                <div className="flex flex-wrap gap-2 rounded-md border bg-muted/40 p-2">
                  {PRESETS.map((c) => (
                    <button key={c} type="button" title={c} onClick={() => setStyle({ background: c })}
                      className="h-6 w-6 rounded-full border transition-transform hover:scale-110"
                      style={{ background: c }} />
                  ))}
                </div>

                {/* Border radius (shorthand px par coin) */}
                <div className="space-y-1.5">
                  <Label className="text-[11px] text-muted-foreground">Arrondi des angles</Label>
                  <CornerRadius
                    corners={parseRadiusPx(radius)}
                    onChange={(c) => setStyle({ borderRadius: serializeRadiusPx(c) })}
                    max={64}
                    suffix="px"
                  />
                </div>
              </>
            )}
          </PopoverContent>
        </Popover>
      )}

      <Separator orientation="vertical" className="mx-1 h-5" />

      {/* Sub-block create / delete */}
      {target.isSub ? (
        <Button variant="ghost" size="icon-sm" className="text-destructive" onMouseDown={keep(deleteSubBlock)} title="Supprimer le sous-bloc (garde le texte)">⧉✕</Button>
      ) : (
        <Button variant="ghost" size="icon-sm" onMouseDown={keep(makeSubBlock)} title="Créer un sous-bloc à partir de la sélection">⧉＋</Button>
      )}

      {isStyled && (
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onMouseDown={keep(() => removeChange(styleKey(tId)))} title="Réinitialiser le style">↺</Button>
      )}
    </div>,
    document.body
  );
}
