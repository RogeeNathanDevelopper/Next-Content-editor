import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getVersions, rollbackToVersion } from "@/lib/content";

async function checkAuth() {
  const cookieStore = await cookies();
  const session = cookieStore.get("admin_session")?.value;
  return session === process.env.ADMIN_SECRET;
}

// GET — list versions
export async function GET() {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  return NextResponse.json({ versions: getVersions() });
}

// POST { versionId } — rollback
export async function POST(req: Request) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { versionId } = (await req.json()) as { versionId: string };
  const ok = rollbackToVersion(versionId);

  if (!ok) {
    return NextResponse.json({ error: "Version introuvable" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
