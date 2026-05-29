export interface ImageMeta {
  src: string;
  alt?: string;
  title?: string;
}

// Stored image values can be either a plain src string (legacy / default)
// or a JSON object { src, alt, title }. This normalises both.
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

export function serializeImageValue(meta: ImageMeta): string {
  return JSON.stringify(meta);
}
