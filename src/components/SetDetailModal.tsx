"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Calendar,
  Camera,
  Edit3,
  Image as ImageIcon,
  Layers,
  MapPin,
  Plus,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import type { LegoSet, SetStatus } from "@/lib/types";
import { SingleSetViewer } from "./three/SingleSetViewer";

const STATUS_LABELS: Record<SetStatus, { label: string; tone: string }> = {
  built: { label: "已拼展示", tone: "bg-emerald-50 text-emerald-700 border-emerald-200/80" },
  boxed: { label: "盒装囤货", tone: "bg-amber-50 text-amber-700 border-amber-200/80" },
  disassembled: { label: "拆散收纳", tone: "bg-neutral-100 text-neutral-600 border-neutral-200" },
  wishlist: { label: "心愿清单", tone: "bg-sky-50 text-sky-700 border-sky-200/80" },
};

interface SetDetailModalProps {
  set: LegoSet | null;
  currency: string;
  onClose: () => void;
  onEdit: (set: LegoSet) => void;
  onDelete: (id: number) => Promise<void>;
  onPhotoAdded: (updated: LegoSet) => void;
}

export function SetDetailModal({
  set,
  currency,
  onClose,
  onEdit,
  onDelete,
  onPhotoAdded,
}: SetDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewMode, setViewMode] = useState<"photo" | "3d">("photo");
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (set) {
      setViewMode("photo");
      setActivePhotoIndex(0);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [set]);

  if (!set) {
    return <dialog ref={dialogRef} className="hidden" />;
  }

  const allPhotos = Array.from(
    new Set([set.cover_image, ...set.photos].filter(Boolean))
  );
  const currentPhoto = allPhotos[activePhotoIndex] || allPhotos[0] || "";
  const delta = set.current_value - set.purchase_price;
  const deltaPercent =
    set.purchase_price > 0 ? (delta / set.purchase_price) * 100 : 0;
  const statusInfo = STATUS_LABELS[set.status] || STATUS_LABELS.built;

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "photo");
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      const { url } = (await uploadRes.json()) as { url: string };

      const nextPhotos = [...allPhotos, url];
      const patchRes = await fetch(`/api/sets/${set.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cover_image: url,
          photos: nextPhotos,
        }),
      });
      if (patchRes.ok) {
        const data = (await patchRes.json()) as { set: LegoSet };
        onPhotoAdded(data.set);
        setActivePhotoIndex(0);
        setViewMode("photo");
      }
    } catch (err) {
      console.error(err);
      alert("上传实拍照片失败，请重试");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async () => {
    if (!confirm(`确定要从画廊中移除「${set.name}」吗？`)) return;
    setDeleting(true);
    try {
      await onDelete(set.id);
      onClose();
    } finally {
      setDeleting(false);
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
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[min(1040px,94vw)] max-h-[90vh] overflow-hidden rounded-3xl border border-neutral-200 bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/35 backdrop:backdrop-blur-xs"
    >
      <div className="grid max-h-[90vh] grid-cols-1 overflow-y-auto lg:grid-cols-12">
        {/* Left Visual Stage: Photo Gallery / 3D Viewer */}
        <div className="flex flex-col justify-between bg-[#fafaf8] p-5 lg:col-span-7 lg:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-neutral-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("photo")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  viewMode === "photo"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                画廊照片
              </button>
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  viewMode === "3d"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D 数模
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleQuickUpload}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:text-neutral-900 disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" />
                {uploading ? "上传中..." : "上传实拍图"}
              </button>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white">
            {viewMode === "3d" ? (
              <SingleSetViewer set={set} />
            ) : currentPhoto ? (
              <img
                src={currentPhoto}
                alt={set.name}
                className="h-full w-full object-contain bg-[#f8f8f6]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-neutral-400">
                <ImageIcon className="h-10 w-10 stroke-[1.3]" />
                <span className="text-xs">暂无照片，点击右上角上传你的实拍图</span>
              </div>
            )}
          </div>

          {/* Photo Thumbnail Strip */}
          {viewMode === "photo" && allPhotos.length > 0 && (
            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
              {allPhotos.map((photo, idx) => (
                <button
                  key={`${photo}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`h-14 w-18 shrink-0 overflow-hidden rounded-xl border transition ${
                    idx === activePhotoIndex
                      ? "border-neutral-900 ring-1 ring-neutral-900"
                      : "border-neutral-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={photo}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-neutral-300 text-neutral-400 transition hover:border-neutral-400 hover:text-neutral-700"
                title="添加实拍图"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Museum Placard Metadata */}
        <div className="flex flex-col justify-between p-6 lg:col-span-5 lg:p-7">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium tracking-wider text-neutral-400">
                  NO. {set.set_number}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusInfo.tone}`}
                >
                  {statusInfo.label}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭详情"
                className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2 className="mt-3 text-xl font-semibold tracking-tight text-neutral-900">
              {set.name}
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              {set.theme} · {set.year} 年
            </p>

            {/* Valuation Card */}
            <div className="mt-6 rounded-2xl border border-neutral-200/80 bg-[#fafaf9] p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-neutral-500">当前预估价值</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-medium ${
                    delta >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  <TrendingUp className="h-3 w-3" />
                  {delta >= 0 ? "+" : ""}
                  {currency}
                  {delta.toLocaleString()} ({deltaPercent >= 0 ? "+" : ""}
                  {deltaPercent.toFixed(1)}%)
                </span>
              </div>
              <div className="mt-1 font-mono text-3xl font-semibold tracking-tight text-neutral-900">
                {currency}
                {set.current_value.toLocaleString()}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-neutral-200/70 pt-3 text-xs">
                <div>
                  <div className="text-neutral-400">实际入手价</div>
                  <div className="mt-0.5 font-mono font-medium text-neutral-800">
                    {currency}
                    {set.purchase_price.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-400">官方发售价 (MSRP)</div>
                  <div className="mt-0.5 font-mono font-medium text-neutral-800">
                    {currency}
                    {set.msrp.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Specs List */}
            <div className="mt-5 space-y-2.5 text-xs text-neutral-600">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                <span className="inline-flex items-center gap-1.5 text-neutral-400">
                  <Layers className="h-3.5 w-3.5" />
                  零件颗粒数
                </span>
                <span className="font-mono font-medium text-neutral-900">
                  {set.pieces.toLocaleString()} pcs
                </span>
              </div>
              {set.purchase_date && (
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                  <span className="inline-flex items-center gap-1.5 text-neutral-400">
                    <Calendar className="h-3.5 w-3.5" />
                    入手日期
                  </span>
                  <span className="font-mono text-neutral-800">
                    {set.purchase_date}
                  </span>
                </div>
              )}
              {set.location && (
                <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                  <span className="inline-flex items-center gap-1.5 text-neutral-400">
                    <MapPin className="h-3.5 w-3.5" />
                    陈列位置
                  </span>
                  <span className="text-neutral-800">{set.location}</span>
                </div>
              )}
            </div>

            {/* Notes */}
            {set.notes && (
              <div className="mt-5">
                <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                  收藏笔记
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                  {set.notes}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-medium text-neutral-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </button>

            <button
              type="button"
              onClick={() => onEdit(set)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              <Edit3 className="h-3.5 w-3.5" />
              编辑藏品 / 上传 3D 模型
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
