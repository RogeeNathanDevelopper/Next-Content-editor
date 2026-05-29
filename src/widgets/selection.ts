// Sub-block helpers. Inline formatting (bold/italic/underline) is NOT done here
// anymore — it is a block-level style flag (see blockStyle.ts), so deleting a
// sub-block also removes its formatting (no orphan <span> left behind).

function shortUuid(): string {
  const raw =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return raw.replace(/-/g, "").slice(0, 8);
}

// Wrap the current selection in a NESTED editable sub-block:
// <span data-editable-id="<parentId>__<uuid>" data-editable-parent="<parentId>">.
// Lives inside the parent's HTML (so it is versioned with the parent) and can be
// styled independently via the `style:<subId>` mechanism. Returns the new id.
export function createSubBlock(parentId: string): string | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const subId = `${parentId}__${shortUuid()}`;
  const span = document.createElement("span");
  span.setAttribute("data-editable-id", subId);
  span.setAttribute("data-editable-parent", parentId);
  try {
    span.appendChild(range.extractContents());
    range.insertNode(span);
    sel.removeAllRanges();
    const r = document.createRange();
    r.selectNodeContents(span);
    sel.addRange(r);
    return subId;
  } catch {
    return null;
  }
}

// Remove the sub-block ENVELOPE only, keeping its text content in place.
// Because formatting is a block-level style (not inner spans), removing the
// envelope + its `style:<id>` entry leaves only the plain text content.
export function unwrapEditableId(id: string): void {
  const span = document.querySelector(`[data-editable-id="${CSS.escape(id)}"]`);
  if (!span || !span.parentNode) return;
  const parent = span.parentNode;
  while (span.firstChild) parent.insertBefore(span.firstChild, span);
  parent.removeChild(span);
}
