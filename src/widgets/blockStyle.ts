export interface BlockStyle {
  // ── Champs CSS (styleMode "css", défaut) ────────────────────────────────
  fontSize?: string;
  color?: string;
  background?: string;
  borderRadius?: string;
  // ── Champs Tailwind (styleMode "tailwind") — noms de classe complets ─────
  // Disjoints des champs CSS : les deux modes ne coexistent pas (v1).
  size?: string; // ex. "text-lg"
  textColor?: string; // ex. "text-red-500"
  bg?: string; // ex. "bg-blue-100"
  radius?: string; // ex. "rounded-md"
  // ── Flags partagés par les deux modes ───────────────────────────────────
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

// Échelle de tailles Tailwind. `px` sert au mapping px→token le plus proche
// (initialisation des boutons A−/A+ depuis la taille calculée de l'élément).
export const TW_SIZE_SCALE = [
  { cls: "text-xs", px: 12 },
  { cls: "text-sm", px: 14 },
  { cls: "text-base", px: 16 },
  { cls: "text-lg", px: 18 },
  { cls: "text-xl", px: 20 },
  { cls: "text-2xl", px: 24 },
  { cls: "text-3xl", px: 30 },
  { cls: "text-4xl", px: 36 },
  { cls: "text-5xl", px: 48 },
] as const;

export const TW_RADII = ["rounded-none", "rounded", "rounded-md", "rounded-lg", "rounded-full"] as const;

// ── Arrondi par coin ──────────────────────────────────────────────────────
// Valeurs par coin, dans l'ordre du shorthand CSS `border-radius` :
// [haut-gauche, haut-droit, bas-droit, bas-gauche].
export type Corners = [number, number, number, number];

// Suffixes Tailwind alignés sur TW_RADII : index = position sur le slider.
// `sfx` se concatène à `rounded` (tous coins) ou `rounded-<coin>` (un coin).
export const TW_RADIUS_STEPS = [
  { label: "0", sfx: "-none", px: 0 },
  { label: "S", sfx: "", px: 4 },
  { label: "M", sfx: "-md", px: 6 },
  { label: "L", sfx: "-lg", px: 8 },
  { label: "○", sfx: "-full", px: 9999 },
] as const;

const TW_CORNER_KEYS = ["tl", "tr", "br", "bl"] as const;

// Parse un shorthand CSS `border-radius` en 4 valeurs px [tl, tr, br, bl].
// Gère les formes à 1/2/3/4 valeurs ; ignore une éventuelle partie elliptique
// (« / »). Les unités non-px retombent sur la composante numérique.
export function parseRadiusPx(value: string | undefined): Corners {
  if (!value) return [0, 0, 0, 0];
  const parts = value
    .split("/")[0]
    .trim()
    .split(/\s+/)
    .map((p) => {
      const m = p.match(/^([\d.]+)/);
      return m ? parseFloat(m[1]) : 0;
    });
  const [a = 0, b = 0, c = 0, d = 0] = parts;
  switch (parts.length) {
    case 1:
      return [a, a, a, a];
    case 2:
      return [a, b, a, b];
    case 3:
      return [a, b, c, b];
    default:
      return [a, b, c, d];
  }
}

// Sérialise 4 valeurs px : valeur unique si tous les coins sont égaux, sinon le
// shorthand complet `tl tr br bl`.
export function serializeRadiusPx(c: Corners): string {
  return c.every((v) => v === c[0]) ? `${c[0]}px` : c.map((v) => `${v}px`).join(" ");
}

const twStepIdx = (sfx: string) => {
  const i = TW_RADIUS_STEPS.findIndex((s) => s.sfx === sfx);
  return i < 0 ? 0 : i;
};

// Parse une chaîne de classes `rounded*` en 4 index de step [tl, tr, br, bl].
// Reconnaît les variantes tous-coins, par-côté (t/r/b/l) et par-coin.
export function parseRadiusTw(value: string | undefined): Corners {
  const out: Corners = [0, 0, 0, 0];
  if (!value) return out;
  for (const cls of value.split(/\s+/)) {
    const m = cls.match(/^rounded(?:-(tl|tr|br|bl|t|r|b|l))?(-none|-sm|-md|-lg|-xl|-2xl|-3xl|-full)?$/);
    if (!m) continue;
    const idx = twStepIdx(m[2] ?? "");
    const set = (...corners: number[]) => corners.forEach((k) => (out[k] = idx));
    switch (m[1]) {
      case "tl": set(0); break;
      case "tr": set(1); break;
      case "br": set(2); break;
      case "bl": set(3); break;
      case "t": set(0, 1); break;
      case "r": set(1, 2); break;
      case "b": set(2, 3); break;
      case "l": set(0, 3); break;
      default: set(0, 1, 2, 3); // pas de coin → tous
    }
  }
  return out;
}

// Sérialise 4 index de step : classe unique si tous égaux, sinon une classe par
// coin (`rounded-tl-md rounded-tr-lg …`). twMerge gère la cascade côté rendu.
export function serializeRadiusTw(c: Corners): string {
  if (c.every((v) => v === c[0])) return `rounded${TW_RADIUS_STEPS[c[0]].sfx}`;
  return c.map((v, i) => `rounded-${TW_CORNER_KEYS[i]}${TW_RADIUS_STEPS[v].sfx}`).join(" ");
}

// Token de taille Tailwind le plus proche d'une valeur en px (calculée).
export function nearestSizeClass(px: number): string {
  let bestIdx = 0;
  for (let i = 1; i < TW_SIZE_SCALE.length; i++) {
    if (Math.abs(TW_SIZE_SCALE[i].px - px) < Math.abs(TW_SIZE_SCALE[bestIdx].px - px)) bestIdx = i;
  }
  return TW_SIZE_SCALE[bestIdx].cls;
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

// styleMode "tailwind" : produit la liste des classes utilitaires gérées par
// l'éditeur (taille / couleur / fond / arrondi + flags). Destinée à passer dans
// `cn()` avec la className d'origine de l'élément (twMerge déduplique les
// conflits, ex. remplacer `text-lg` par `text-xl`).
export function blockStyleToClasses(style: BlockStyle): string {
  const cls: string[] = [];
  if (style.size) cls.push(style.size);
  if (style.textColor) cls.push(style.textColor);
  if (style.bg) cls.push(style.bg);
  if (style.radius) cls.push(style.radius);
  if (style.bold) cls.push("font-bold");
  if (style.italic) cls.push("italic");
  if (style.underline) cls.push("underline");
  return cls.join(" ");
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
