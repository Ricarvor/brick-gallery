"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { GallerySettings } from "@/lib/types";

interface SettingsModalProps {
  open: boolean;
  settings: GallerySettings;
  onClose: () => void;
  onSaved: (updated: GallerySettings) => void;
}

export function SettingsModal({
  open,
  settings,
  onClose,
  onSaved,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<GallerySettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setForm(settings);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: GallerySettings };
        onSaved(data.settings);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(480px,92vw)] overflow-hidden rounded-3xl border border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/35 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <h2 className="text-base font-semibold tracking-tight">画廊设置</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              画廊名称
            </label>
            <input
              type="text"
              value={form.gallery_title}
              onChange={(e) =>
                setForm((p) => ({ ...p, gallery_title: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              副标题
            </label>
            <input
              type="text"
              value={form.gallery_subtitle}
              onChange={(e) =>
                setForm((p) => ({ ...p, gallery_subtitle: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              默认货币符号
            </label>
            <select
              value={form.currency}
              onChange={(e) =>
                setForm((p) => ({ ...p, currency: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            >
              <option value="¥">¥ 人民币 (CNY)</option>
              <option value="$">$ 美元 (USD)</option>
              <option value="€">€ 欧元 (EUR)</option>
              <option value="HK$">HK$ 港币 (HKD)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              Rebrickable API Key（可选）
            </label>
            <input
              type="password"
              placeholder="填入后可在新增藏品时按套装编号一键拉取数据"
              value={form.rebrickable_api_key}
              onChange={(e) =>
                setForm((p) => ({ ...p, rebrickable_api_key: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-neutral-900"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-400">
              在 rebrickable.com 免费注册账号并在 Settings → API 中生成 Key，填在此处即可保存在本地 SQLite 数据库中。
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-neutral-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-neutral-900 px-5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving ? "保存中..." : "保存设置"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
