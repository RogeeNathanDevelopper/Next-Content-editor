import DOMPurify from "isomorphic-dompurify";

export interface SanitizeOptions {
  /** Balises HTML autorisées. Défaut : formatage inline + liens. */
  allowedTags?: string[];
  /** Attributs autorisés. Défaut : liens + classes/style + data-editable-*. */
  allowedAttributes?: string[];
}

// Formatage inline produit par l'éditeur (BlockFormatBar / InlineToolbar) + liens.
// Volontairement restrictif : pas de <script>, <iframe>, gestionnaires onX, etc.
const DEFAULT_ALLOWED_TAGS = [
  "b", "strong", "i", "em", "u", "s", "span", "a", "br", "sub", "sup",
];

// Les attributs data-editable-* sont INDISPENSABLES : ils portent l'identité des
// sous-blocs (data-editable-id / -parent / -active). class + style portent le
// rendu visuel des sous-blocs.
const DEFAULT_ALLOWED_ATTR = [
  "href", "target", "rel", "class", "style",
  "data-editable-id", "data-editable-parent", "data-editable-active",
];

/**
 * Nettoie un fragment HTML selon une allowlist. Fonctionne côté client ET
 * serveur (isomorphic-dompurify), pour que le consommateur puisse l'appeler
 * dans ses Server Components avant un `dangerouslySetInnerHTML`.
 */
export function sanitizeHtml(html: string, opts: SanitizeOptions = {}): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: opts.allowedTags ?? DEFAULT_ALLOWED_TAGS,
    ALLOWED_ATTR: opts.allowedAttributes ?? DEFAULT_ALLOWED_ATTR,
    ALLOW_DATA_ATTR: true,
  });
}
