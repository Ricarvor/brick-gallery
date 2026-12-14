import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const PHOTO_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"]);
const MODEL_EXTS = new Set([".glb", ".gltf", ".ldr", ".mpd"]);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "photo");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请上传有效文件" }, { status: 400 });
    }

    const originalExt = path.extname(file.name).toLowerCase();
    const isModel = kind === "model" || MODEL_EXTS.has(originalExt);

    if (isModel && !MODEL_EXTS.has(originalExt)) {
      return NextResponse.json(
        { error: "3D 模型仅支持 .glb / .gltf / .ldr / .mpd 格式" },
        { status: 400 }
      );
    }

    if (!isModel && !PHOTO_EXTS.has(originalExt)) {
      return NextResponse.json(
        { error: "图片仅支持 JPG / PNG / WebP / GIF / AVIF / SVG 格式" },
        { status: 400 }
      );
    }

    const folder = isModel ? "models" : "photos";
    const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(uploadDir, { recursive: true });

    const safeName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${originalExt}`;
    const targetPath = path.join(uploadDir, safeName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, buffer);

    return NextResponse.json({
      url: `/uploads/${folder}/${safeName}`,
      kind: isModel ? "model" : "photo",
      filename: file.name,
    });
  } catch (err) {
    console.error("POST /api/upload failed:", err);
    return NextResponse.json({ error: "上传文件失败" }, { status: 500 });
  }
}
