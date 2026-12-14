import { NextRequest, NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/db";
import type { GallerySettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<GallerySettings>;
    const updated = updateSettings(body);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("PATCH /api/settings failed:", err);
    return NextResponse.json({ error: "保存设置失败" }, { status: 500 });
  }
}
