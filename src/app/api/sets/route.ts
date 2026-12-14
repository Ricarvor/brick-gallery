import { NextRequest, NextResponse } from "next/server";
import { computeStats, createSet, listSets } from "@/lib/db";
import type { LegoSetInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sets = listSets();
    const stats = computeStats(sets);
    return NextResponse.json({ sets, stats });
  } catch (err) {
    console.error("GET /api/sets failed:", err);
    return NextResponse.json(
      { error: "无法读取藏品数据" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<LegoSetInput>;
    if (!body.set_number?.trim() || !body.name?.trim()) {
      return NextResponse.json(
        { error: "套装编号和名称为必填项" },
        { status: 400 }
      );
    }

    const created = createSet({
      set_number: body.set_number,
      name: body.name,
      theme: body.theme || "Other",
      year: Number(body.year) || new Date().getFullYear(),
      pieces: Number(body.pieces) || 0,
      purchase_price: Number(body.purchase_price) || 0,
      msrp: Number(body.msrp) || 0,
      current_value:
        body.current_value !== undefined
          ? Number(body.current_value)
          : Number(body.purchase_price) || 0,
      currency: body.currency || "¥",
      status: body.status || "built",
      purchase_date: body.purchase_date || "",
      location: body.location || "",
      notes: body.notes || "",
      cover_image: body.cover_image || "",
      photos: Array.isArray(body.photos) ? body.photos : [],
      model_3d_url: body.model_3d_url || "",
      preset_3d: body.preset_3d || "classic-brick",
      accent_color: body.accent_color || "#111111",
    });

    return NextResponse.json({ set: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/sets failed:", err);
    return NextResponse.json(
      { error: "创建藏品失败" },
      { status: 500 }
    );
  }
}
