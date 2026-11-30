import { NextResponse, type NextRequest } from "next/server";
import { getPhotoUri } from "@/lib/places";

// Yalnızca "places/<id>/photos/<ref>" biçimindeki adlara izin verilir.
const NAME_RE = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name") ?? "";
  const w = Number(request.nextUrl.searchParams.get("w") ?? 600);
  const width = Number.isFinite(w) ? Math.min(Math.max(Math.round(w), 100), 1600) : 600;

  if (!NAME_RE.test(name)) {
    return NextResponse.json({ error: "invalid photo name" }, { status: 400 });
  }

  const uri = await getPhotoUri(name, width);
  if (!uri) {
    return NextResponse.json({ error: "photo not found" }, { status: 404 });
  }

  return NextResponse.redirect(uri, {
    status: 302,
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}
