import { NextRequest, NextResponse } from "next/server";
import { deleteSet, getSetById, updateSet } from "@/lib/db";
import type { LegoSetInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "无效的 ID" }, { status: 400 });
  }

  const found = getSetById(numId);
  if (!found) {
    return NextResponse.json({ error: "未找到该藏品" }, { status: 404 });
  }
  return NextResponse.json({ set: found });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "无效的 ID" }, { status: 400 });
    }

    const patch = (await request.json()) as Partial<LegoSetInput>;
    const updated = updateSet(numId, patch);
    if (!updated) {
      return NextResponse.json({ error: "未找到该藏品" }, { status: 404 });
    }
    return NextResponse.json({ set: updated });
  } catch (err) {
    console.error("PATCH /api/sets/[id] failed:", err);
    return NextResponse.json({ error: "更新藏品失败" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "无效的 ID" }, { status: 400 });
  }

  const deleted = deleteSet(numId);
  if (!deleted) {
    return NextResponse.json({ error: "未找到该藏品" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
