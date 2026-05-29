import { NextResponse } from "next/server";
import type { ChangeRecord } from "content-editor-next";

export async function POST(req: Request) {
  const body: { changes: ChangeRecord[] } = await req.json();
  const { changes } = body;

  // In production: persist to your DB or CMS here.
  // For the demo, we log and return success.
  console.log(`[editable] Saving ${changes.length} change(s):`);
  for (const c of changes) {
    const preview = c.newValue.slice(0, 60);
    console.log(`  [${c.id}] "${c.oldValue}" → "${preview}"`);
  }

  return NextResponse.json({ ok: true, saved: changes.length });
}
