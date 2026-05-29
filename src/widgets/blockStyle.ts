export interface BlockStyle {
  fontSize?: string;
  color?: string;
  background?: string;
  borderRadius?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface BlockInlineStyle {
  color?: string;
  background?: string;
  borderRadius?: string;
  fontWeight?: number;
  fontStyle?: string;
  textDecoration?: string;
}

// Style overrides are stored as a separate change keyed `style:<id>`.
export const styleKey = (id: string) => `style:${id}`;

// Responsive font scaling: desktop is the source of truth, tablet/mobile are
// derived by applying a ratio. Editing happens in desktop.
export const FONT_BREAKPOINTS = [
  { maxWidth: 1024, ratio: 0.85 }, // tablet
  { maxWidth: 640, ratio: 0.72 }, // mobile
] as const;

export function parseBlockStyle(raw: string | undefined): BlockStyle {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw);
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
}

export function serializeBlockStyle(style: BlockStyle): string {
  return JSON.stringify(style);
}

// React inline style — color/background + bold/italic/underline. font-size is
// intentionally NOT inline so responsive media queries can apply (inline beats
// @media).
export function blockStyleToInline(style: BlockStyle): BlockInlineStyle {
  const out: BlockInlineStyle = {};
  if (style.color) out.color = style.color;
  if (style.background) out.background = style.background;
  if (style.borderRadius) out.borderRadius = style.borderRadius;
  if (style.bold) out.fontWeight = 700;
  if (style.italic) out.fontStyle = "italic";
  if (style.underline) out.textDecoration = "underline";
  return out;
}

// Doubled attribute selector → specificity (0,2,0), enough to beat class-based
// sizing such as `.hero h1 { font-size: … }` without using !important.
function fontSelector(id: string): string {
  const a = `[data-editable-id="${id}"]`;
  return `${a}${a}`;
}

// Desktop rule + tablet/mobile media queries derived from the desktop px value.
export function responsiveFontCss(id: string, fontSize: string): string {
  const sel = fontSelector(id);
  const base = `${sel}{font-size:${fontSize}}`;
  const m = fontSize.match(/^([\d.]+)px$/);
  if (!m) return base; // non-px units: keep a single value
  const px = parseFloat(m[1]);
  const scaled = FONT_BREAKPOINTS.map(
    ({ maxWidth, ratio }) =>
      `@media (max-width:${maxWidth}px){${sel}{font-size:${Math.round(px * ratio * 100) / 100}px}}`
  );
  return [base, ...scaled].join("\n");
}

// Build a stylesheet from a map of id -> raw style JSON.
// - font-size: responsive (desktop + scaled tablet/mobile) for every block.
// - color/background: only for nested sub-blocks (raw-HTML spans with no inline
//   style); top-level blocks apply these inline. No !important anywhere.
export function buildStyleSheet(styles: Record<string, string>): string {
  const out: string[] = [];
  for (const [id, raw] of Object.entries(styles)) {
    const s = parseBlockStyle(raw);
    if (s.fontSize) out.push(responsiveFontCss(id, s.fontSize));
    if (id.includes("__")) {
      const decls: string[] = [];
      if (s.color) decls.push(`color:${s.color}`);
      if (s.background) decls.push(`background:${s.background}`);
      if (s.borderRadius) decls.push(`border-radius:${s.borderRadius}`);
      if (s.bold) decls.push(`font-weight:700`);
      if (s.italic) decls.push(`font-style:italic`);
      if (s.underline) decls.push(`text-decoration:underline`);
      // a background on an inline sub-block reads better with a little padding
      if (s.background) decls.push(`padding:0.1em 0.3em`);
      if (decls.length) out.push(`[data-editable-id="${id}"]{${decls.join(";")}}`);
    }
  }
  return out.join("\n");
}
