import { NextRequest, NextResponse } from "next/server";
import { getSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rawSetNum = request.nextUrl.searchParams.get("set_num")?.trim();
  if (!rawSetNum) {
    return NextResponse.json({ error: "请提供套装编号" }, { status: 400 });
  }

  const settings = getSettings();
  const apiKey = settings.rebrickable_api_key || process.env.REBRICKABLE_API_KEY || "";
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "尚未配置 Rebrickable API Key。请在右上角「设置」中填入免费 Key，或直接手动录入套装信息。",
      },
      { status: 400 }
    );
  }

  const normalized = rawSetNum.includes("-") ? rawSetNum : `${rawSetNum}-1`;

  try {
    const res = await fetch(
      `https://rebrickable.com/api/v3/lego/sets/${encodeURIComponent(normalized)}/`,
      {
        headers: {
          Authorization: `key ${apiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Rebrickable 未找到编号 ${rawSetNum}（状态码 ${res.status}）` },
        { status: res.status === 404 ? 404 : 502 }
      );
    }

    const data = (await res.json()) as {
      set_num: string;
      name: string;
      year: number;
      num_parts: number;
      set_img_url: string | null;
      theme_id: number;
    };

    let themeName = "LEGO";
    if (data.theme_id) {
      const themeRes = await fetch(
        `https://rebrickable.com/api/v3/lego/themes/${data.theme_id}/`,
        {
          headers: { Authorization: `key ${apiKey}` },
          cache: "no-store",
        }
      );
      if (themeRes.ok) {
        const themeData = (await themeRes.json()) as { name?: string };
        if (themeData.name) themeName = themeData.name;
      }
    }

    return NextResponse.json({
      set_number: rawSetNum.replace(/-1$/, ""),
      name: data.name,
      year: data.year,
      pieces: data.num_parts,
      theme: themeName,
      cover_image: data.set_img_url || "",
    });
  } catch (err) {
    console.error("Rebrickable lookup failed:", err);
    return NextResponse.json(
      { error: "连接 Rebrickable API 失败，请检查网络或 API Key" },
      { status: 502 }
    );
  }
}
