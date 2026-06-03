// Pure, client-safe types & helpers (NO fs imports).
// Safe to import from both Client and Server Components.
import type React from "react";
// twMerge directement (util pur, server-safe) — surtout PAS `cn` depuis le
// barrel "use client" de la lib, qui deviendrait une référence client et ne
// pourrait pas s'exécuter au rendu serveur.
import { twMerge } from "tailwind-merge";

export type ContentMap = Record<string, string>;

// Override de style inline d'un bloc (styleMode "css") : color/background/etc.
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

// Tailwind class override (styleMode "tailwind") : on ré-applique les classes
// éditées (taille/couleur/fond/arrondi) stockées dans `style:<id>`. Les pages
// CSS n'ont jamais ces champs → renvoie "" et ne perturbe rien.
function tailwindClassesFor(content: ContentMap, id: string): string {
  const raw = content[`style:${id}`];
  if (!raw) return "";
  try {
    const s = JSON.parse(raw);
    return [s.size, s.textColor, s.bg, s.radius].filter(Boolean).join(" ");
  } catch {
    return "";
  }
}

// Spread onto an editable text element so saved rich-text (bold/italic/links)
// renders as HTML instead of escaped literal tags. Keeps the literal tag so
// EditableRoot's wrapTree can still detect & wrap it in edit mode.
// - styleMode "css"  : l'override est appliqué INLINE (merge sur `baseStyle`).
// - styleMode "tailwind" : les classes éditées sont fusionnées (twMerge) avec
//   `baseClassName` — qui DOIT alors passer par ici (pas sur l'élément) pour que
//   la classe éditée écrase la classe de base (ex. text-4xl → text-xl).
export function richProps(
  content: ContentMap,
  id: string,
  baseStyle?: React.CSSProperties,
  baseClassName?: string
) {
  const override = blockStyleFor(content, id);
  const merged = twMerge(`${baseClassName ?? ""} ${tailwindClassesFor(content, id)}`).trim();
  return {
    "data-editable-id": id,
    ...(merged ? { className: merged } : {}),
    style: { ...baseStyle, ...override },
    dangerouslySetInnerHTML: { __html: content[id] ?? "" },
  };
}

// Lie `content` une seule fois pour ne plus le repasser à chaque appel, et
// remonte `className` en 2e argument (le cas courant) — fini le `undefined`
// positionnel. Le style inline reste possible en 3e argument optionnel.
//   const r = bindRich(content);
//   <h1 {...r("hero-title", "mt-4 text-4xl font-extrabold")} />
export function bindRich(content: ContentMap) {
  return (id: string, baseClassName?: string, baseStyle?: React.CSSProperties) =>
    richProps(content, id, baseStyle, baseClassName);
}
