import { buildContentStyleSheet, type ContentMap } from "@/lib/contentTypes";

// Emits a <style> block applying per-block font-size / color overrides
// (stored under `style:<id>` keys) on both public and admin pages.
export function ContentStyles({ content }: { content: ContentMap }) {
  const css = buildContentStyleSheet(content);
  if (!css) return null;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
