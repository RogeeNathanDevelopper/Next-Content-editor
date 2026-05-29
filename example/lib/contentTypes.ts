// Pure, client-safe types & helpers (NO fs imports).
// Safe to import from both Client and Server Components.
import type React from "react";

export type ContentMap = Record<string, string>;

export interface ImageMeta {
  src: string;
  alt?: string;
  title?: string;
}

export function parseImageValue(raw: string, fallbackSrc = ""): ImageMeta {
  if (!raw) return { src: fallbackSrc };
  try {
    const obj = JSON.parse(raw);
    if (obj && typeof obj === "object" && typeof obj.src === "string") {
      return { src: obj.src, alt: obj.alt, title: obj.title };
    }
  } catch {
    /* not JSON — treat as plain src */
  }
  return { src: raw };
}

// Parse the per-block style override (font-size / color) for a top-level block.
// Inline override: only color/background. font-size is applied via responsive
// CSS (see buildContentStyleSheet) so it can scale per breakpoint.
export function blockStyleFor(content: ContentMap, id: string): React.CSSProperties {
  const raw = content[`style:${id}`];
  if (!raw) return {};
  try {
    const s = JSON.parse(raw);
    const out: React.CSSProperties = {};
    if (s.color) out.color = s.color;
    if (s.background) out.background = s.background;
    if (s.borderRadius) out.borderRadius = s.borderRadius;
    if (s.bold) out.fontWeight = 700;
    if (s.italic) out.fontStyle = "italic";
    if (s.underline) out.textDecoration = "underline";
    return out;
  } catch {
    return {};
  }
}

// Spread onto an editable text element so saved rich-text (bold/italic/links)
// renders as HTML instead of escaped literal tags. Keeps the literal tag so
// EditableRoot's wrapTree can still detect & wrap it in edit mode.
// The block-style override is applied INLINE (merged over `baseStyle`) so it
// wins predictably without !important. Pass any literal style via `baseStyle`.
export function richProps(content: ContentMap, id: string, baseStyle?: React.CSSProperties) {
  const override = blockStyleFor(content, id);
  return {
    "data-editable-id": id,
    style: { ...baseStyle, ...override },
    dangerouslySetInnerHTML: { __html: content[id] ?? "" },
  };
}

// Responsive font scaling — must mirror the package (desktop is the source of
// truth, tablet/mobile derived by ratio).
const FONT_BREAKPOINTS = [
  { maxWidth: 1024, ratio: 0.85 }, // tablet
  { maxWidth: 640, ratio: 0.72 }, // mobile
];

function responsiveFontCss(id: string, fontSize: string): string {
  const a = `[data-editable-id="${id}"]`;
  const sel = `${a}${a}`; // specificity (0,2,0) — beats class-based sizing
  const base = `${sel}{font-size:${fontSize}}`;
  const m = fontSize.match(/^([\d.]+)px$/);
  if (!m) return base;
  const px = parseFloat(m[1]);
  const scaled = FONT_BREAKPOINTS.map(
    ({ maxWidth, ratio }) =>
      `@media (max-width:${maxWidth}px){${sel}{font-size:${Math.round(px * ratio * 100) / 100}px}}`
  );
  return [base, ...scaled].join("\n");
}

// Published stylesheet:
// - font-size: responsive (desktop + scaled tablet/mobile) for EVERY block.
// - color/background: only nested sub-blocks (top-level uses inline via richProps).
export function buildContentStyleSheet(content: ContentMap): string {
  const out: string[] = [];
  for (const [k, raw] of Object.entries(content)) {
    if (!k.startsWith("style:")) continue;
    const id = k.slice("style:".length);
    let style: { fontSize?: string; color?: string; background?: string; borderRadius?: string; bold?: boolean; italic?: boolean; underline?: boolean } = {};
    try { style = JSON.parse(raw); } catch { continue; }
    if (style.fontSize) out.push(responsiveFontCss(id, style.fontSize));
    if (id.includes("__")) {
      const decls: string[] = [];
      if (style.color) decls.push(`color:${style.color}`);
      if (style.background) decls.push(`background:${style.background}`);
      if (style.borderRadius) decls.push(`border-radius:${style.borderRadius}`);
      if (style.bold) decls.push(`font-weight:700`);
      if (style.italic) decls.push(`font-style:italic`);
      if (style.underline) decls.push(`text-decoration:underline`);
      if (style.background) decls.push(`padding:0.1em 0.3em`);
      if (decls.length) out.push(`[data-editable-id="${id}"]{${decls.join(";")}}`);
    }
  }
  return out.join("\n");
}
