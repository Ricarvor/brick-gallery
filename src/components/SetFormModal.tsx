"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Search, Upload, X } from "lucide-react";
import type { LegoSet, LegoSetInput, Preset3DType, SetStatus } from "@/lib/types";

interface SetFormModalProps {
  open: boolean;
  editingSet: LegoSet | null;
  currency: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const EMPTY_FORM: LegoSetInput = {
  set_number: "",
  name: "",
  theme: "Technic 机械组",
  year: new Date().getFullYear(),
  pieces: 0,
  purchase_price: 0,
  msrp: 0,
  current_value: 0,
  currency: "¥",
  status: "built",
  purchase_date: "",
  location: "",
  notes: "",
  cover_image: "",
  photos: [],
  model_3d_url: "",
  preset_3d: "classic-brick",
  accent_color: "#22c55e",
};

export function SetFormModal({
  open,
  editingSet,
  currency,
  onClose,
  onSaved,
}: SetFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<LegoSetInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setErrorMsg("");
      if (editingSet) {
        setForm({
          set_number: editingSet.set_number,
          name: editingSet.name,
          theme: editingSet.theme,
          year: editingSet.year,
          pieces: editingSet.pieces,
          purchase_price: editingSet.purchase_price,
          msrp: editingSet.msrp,
          current_value: editingSet.current_value,
          currency: editingSet.currency || currency,
          status: editingSet.status,
          purchase_date: editingSet.purchase_date,
          location: editingSet.location,
          notes: editingSet.notes,
          cover_image: editingSet.cover_image,
          photos: editingSet.photos,
          model_3d_url: editingSet.model_3d_url,
          preset_3d: editingSet.preset_3d,
          accent_color: editingSet.accent_color,
        });
      } else {
        setForm({ ...EMPTY_FORM, currency });
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editingSet, currency]);

  const handleLookupRebrickable = async () => {
    if (!form.set_number.trim()) {
      setErrorMsg("请先输入套装编号（例如 42224 或 76206）");
      return;
    }
    setLookingUp(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/rebrickable?set_num=${encodeURIComponent(form.set_number.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "查询失败");
        return;
      }
      setForm((prev) => ({
        ...prev,
        set_number: data.set_number || prev.set_number,
        name: data.name || prev.name,
        theme: data.theme || prev.theme,
        year: data.year || prev.year,
        pieces: data.pieces || prev.pieces,
        cover_image: prev.cover_image || data.cover_image || "",
        photos:
          data.cover_image && !(prev.photos || []).includes(data.cover_image)
            ? [...(prev.photos || []), data.cover_image]
            : prev.photos,
      }));
    } catch {
      setErrorMsg("网络错误，无法连接 Rebrickable");
    } finally {
      setLookingUp(false);
    }
  };

  const handleFileUpload = async (
    file: File,
    kind: "photo" | "model"
  ) => {
    if (kind === "photo") setUploadingPhoto(true);
    else setUploadingModel(true);
    setErrorMsg("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "上传失败");
        return;
      }
      if (kind === "photo") {
        setForm((prev) => ({
          ...prev,
          cover_image: data.url,
          photos: [data.url, ...(prev.photos || []).filter((p) => p !== data.url)],
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          model_3d_url: data.url,
        }));
      }
    } catch {
      setErrorMsg("文件上传失败");
    } finally {
      setUploadingPhoto(false);
      setUploadingModel(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.set_number.trim() || !form.name.trim()) {
      setErrorMsg("请填写套装编号和名称");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const url = editingSet ? `/api/sets/${editingSet.id}` : "/api/sets";
      const method = editingSet ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "保存失败");
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setErrorMsg("保存失败，请重试");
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
      className="m-auto w-[min(680px,94vw)] max-h-[90vh] overflow-hidden rounded-3xl border border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/35 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col">
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <h2 className="text-base font-semibold tracking-tight">
            {editingSet ? `编辑藏品 #${editingSet.set_number}` : "添加新的乐高藏品"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭表单"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Set Number + Rebrickable auto-fetch */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                套装编号 *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="例如 42224 / 76206"
                  value={form.set_number}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, set_number: e.target.value }))
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
                />
                <button
                  type="button"
                  disabled={lookingUp}
                  onClick={handleLookupRebrickable}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  {lookingUp ? "查询中..." : "自动拉取"}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                拼装状态
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as SetStatus }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-neutral-900"
              >
                <option value="built">已拼展示</option>
                <option value="boxed">盒装囤货</option>
                <option value="disassembled">拆散收纳</option>
                <option value="wishlist">心愿清单</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              套装名称 *
            </label>
            <input
              type="text"
              required
              placeholder="例如：保时捷 911 GT3 R REXY AO Racing（绿恐龙）"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-neutral-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                系列 Theme
              </label>
              <input
                type="text"
                placeholder="Technic / Marvel / Icons"
                value={form.theme}
                onChange={(e) => setForm((p) => ({ ...p, theme: e.target.value }))}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                发售年份
              </label>
              <input
                type="number"
                value={form.year}
                onChange={(e) =>
                  setForm((p) => ({ ...p, year: Number(e.target.value) || 0 }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                颗粒数 (Pieces)
              </label>
              <input
                type="number"
                value={form.pieces}
                onChange={(e) =>
                  setForm((p) => ({ ...p, pieces: Number(e.target.value) || 0 }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
          </div>

          {/* Pricing Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                实际入手价 ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                value={form.purchase_price}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    purchase_price: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                当前估值 ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                value={form.current_value}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    current_value: Number(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                官方发售价 ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                value={form.msrp}
                onChange={(e) =>
                  setForm((p) => ({ ...p, msrp: Number(e.target.value) || 0 }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 font-mono text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
          </div>

          {/* Media & 3D Model Uploads */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-neutral-200/80 bg-[#fafaf9] p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                封面 / 实拍照片
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-white px-3 py-3 text-xs font-medium text-neutral-600 transition hover:border-neutral-900 hover:text-neutral-900">
                <Upload className="h-3.5 w-3.5" />
                {uploadingPhoto ? "上传中..." : "点击上传实拍图"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "photo");
                  }}
                />
              </label>
              {form.cover_image && (
                <div className="mt-2 truncate font-mono text-[11px] text-neutral-400">
                  已选：{form.cover_image}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                3D 数模（Studio 导出 .glb）
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-white px-3 py-3 text-xs font-medium text-neutral-600 transition hover:border-neutral-900 hover:text-neutral-900">
                <Box className="h-3.5 w-3.5" />
                {uploadingModel ? "上传中..." : "上传 .glb / .gltf 模型"}
                <input
                  type="file"
                  accept=".glb,.gltf,.ldr,.mpd"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "model");
                  }}
                />
              </label>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] text-neutral-400">或选内置 3D：</span>
                <select
                  value={form.preset_3d}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      preset_3d: e.target.value as Preset3DType,
                    }))
                  }
                  className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] outline-none"
                >
                  <option value="classic-brick">经典积木雕塑</option>
                  <option value="porsche-rexy">保时捷 911 绿恐龙</option>
                  <option value="iron-man">钢铁侠战甲</option>
                </select>
              </div>
            </div>
          </div>

          {/* Date, Location, Accent Color */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                入手日期
              </label>
              <input
                type="date"
                value={form.purchase_date}
                onChange={(e) =>
                  setForm((p) => ({ ...p, purchase_date: e.target.value }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                陈列 / 收纳位置
              </label>
              <input
                type="text"
                placeholder="例如：书房展柜 A1"
                value={form.location}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-600">
                展台标识色
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.accent_color || "#111111"}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, accent_color: e.target.value }))
                  }
                  className="h-9 w-12 cursor-pointer rounded-lg border border-neutral-200 bg-white p-1"
                />
                <span className="font-mono text-xs text-neutral-500">
                  {form.accent_color}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-neutral-600">
              收藏笔记
            </label>
            <textarea
              rows={3}
              placeholder="记录拼装体验、购买渠道或纪念意义..."
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-neutral-900"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-neutral-900 px-5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving ? "保存中..." : editingSet ? "保存修改" : "收入画廊"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
