import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getContent, saveContent, createVersion } from "@/lib/content";
import type { ChangeRecord } from "content-editor-next";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const session = cookieStore.get("admin_session")?.value;

  if (!session || session !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { changes, label } = (await req.json()) as {
    changes: ChangeRecord[];
    label?: string;
  };

  const current = getContent();
  for (const change of changes) {
    current[change.id] = change.newValue;
  }
  saveContent(current);

  const versionLabel =
    label?.trim() ||
    `Version du ${new Date().toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    })}`;
  const version = createVersion(versionLabel, current);

  return NextResponse.json({ ok: true, version });
}
