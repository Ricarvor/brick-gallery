"use client";

import { useMemo, useState } from "react";
import {
  Box,
  Grid,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import type {
  CollectionStats,
  GallerySettings,
  LegoSet,
  SetStatus,
} from "@/lib/types";
import { Showroom3D } from "./three/Showroom3D";
import { SetDetailModal } from "./SetDetailModal";
import { SetFormModal } from "./SetFormModal";
import { SettingsModal } from "./SettingsModal";

const STATUS_BADGE: Record<SetStatus, { label: string; dot: string }> = {
  built: { label: "已拼展示", dot: "bg-emerald-500" },
  boxed: { label: "盒装囤货", dot: "bg-amber-400" },
  disassembled: { label: "拆散收纳", dot: "bg-neutral-400" },
  wishlist: { label: "心愿清单", dot: "bg-sky-400" },
};

type SortKey = "newest" | "value-desc" | "pieces-desc" | "year-desc";

interface BrickGalleryAppProps {
  initialSets: LegoSet[];
  initialStats: CollectionStats;
  initialSettings: GallerySettings;
}

export function BrickGalleryApp({
  initialSets,
  initialStats,
  initialSettings,
}: BrickGalleryAppProps) {
  const [sets, setSets] = useState<LegoSet[]>(initialSets);
  const [stats, setStats] = useState<CollectionStats>(initialStats);
  const [settings, setSettings] = useState<GallerySettings>(initialSettings);

  const [activeTab, setActiveTab] = useState<"gallery" | "showroom">("gallery");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTheme, setSelectedTheme] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const [inspectingSet, setInspectingSet] = useState<LegoSet | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<LegoSet | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const currency = settings.currency || "¥";

  const refreshData = async () => {
    const res = await fetch("/api/sets", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        sets: LegoSet[];
        stats: CollectionStats;
      };
      setSets(data.sets);
      setStats(data.stats);
      if (inspectingSet) {
        const refreshed = data.sets.find((s) => s.id === inspectingSet.id) || null;
        setInspectingSet(refreshed);
      }
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/sets/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
    }
  };

  const themes = useMemo(() => {
    const unique = new Set<string>();
    for (const s of sets) {
      if (s.theme) unique.add(s.theme);
    }
    return Array.from(unique);
  }, [sets]);

  const filteredSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = sets.filter((s) => {
      if (selectedTheme !== "all" && s.theme !== selectedTheme) return false;
      if (selectedStatus !== "all" && s.status !== selectedStatus) return false;
      if (q) {
        const hay = `${s.set_number} ${s.name} ${s.theme} ${s.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "value-desc":
          return b.current_value - a.current_value;
        case "pieces-desc":
          return b.pieces - a.pieces;
        case "year-desc":
          return b.year - a.year;
        default:
          return b.id - a.id;
      }
    });
  }, [sets, searchQuery, selectedTheme, selectedStatus, sortBy]);

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white">
      {/* Top Minimalist Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/75 bg-white/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 text-white">
              <div className="grid grid-cols-2 gap-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              </div>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-neutral-900">
                {settings.gallery_title}
              </h1>
              <p className="hidden text-[11px] text-neutral-400 sm:block">
                {settings.gallery_subtitle}
              </p>
            </div>
          </div>

          {/* Center View Switcher */}
          <nav className="inline-flex rounded-full border border-neutral-200/90 bg-[#f7f7f5] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("gallery")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                activeTab === "gallery"
                  ? "bg-white text-neutral-900 shadow-xs"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              画廊陈列
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("showroom")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                activeTab === "showroom"
                  ? "bg-white text-neutral-900 shadow-xs"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D 展厅
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingSet(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">添加藏品</span>
              <span className="sm:hidden">添加</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="画廊设置"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-neutral-300 hover:text-neutral-900"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {activeTab === "showroom" ? (
          <section>
            <Showroom3D
              sets={sets}
              currency={currency}
              onInspectSet={(set) => setInspectingSet(set)}
            />
          </section>
        ) : (
          <>
            {/* Minimalist Collection Value & Asset Strip */}
            <section className="grid grid-cols-2 gap-4 border-b border-neutral-100 pb-8 lg:grid-cols-4 lg:gap-6">
              <div className="rounded-2xl border border-neutral-200/75 bg-[#fafaf9] p-5">
                <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                  当前总估值
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                  {currency}
                  {stats.totalCurrentValue.toLocaleString()}
                </div>
                <div
                  className={`mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-medium ${
                    stats.valueDelta >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  <TrendingUp className="h-3 w-3" />
                  {stats.valueDelta >= 0 ? "+" : ""}
                  {currency}
                  {stats.valueDelta.toLocaleString()} (
                  {stats.valueDeltaPercent >= 0 ? "+" : ""}
                  {stats.valueDeltaPercent.toFixed(1)}%)
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200/75 bg-white p-5">
                <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                  实际入手总成本
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                  {currency}
                  {stats.totalPurchaseCost.toLocaleString()}
                </div>
                <div className="mt-1.5 font-mono text-xs text-neutral-400">
                  官方总定价 {currency}
                  {stats.totalMsrp.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200/75 bg-white p-5">
                <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                  在库藏品数
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                  {stats.totalSets}
                  <span className="ml-1 text-sm font-normal text-neutral-400">
                    套
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-neutral-400">
                  已拼 {stats.byStatus.built} · 囤货 {stats.byStatus.boxed} · 含 3D{" "}
                  {stats.modelsWith3D}
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200/75 bg-white p-5">
                <div className="text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
                  累计零件颗粒
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
                  {stats.totalPieces.toLocaleString()}
                </div>
                <div className="mt-1.5 text-xs text-neutral-400">
                  平均每套{" "}
                  {stats.totalSets > 0
                    ? Math.round(stats.totalPieces / stats.totalSets).toLocaleString()
                    : 0}{" "}
                  pcs
                </div>
              </div>
            </section>

            {/* Filter & Search Bar */}
            <section className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedTheme("all")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    selectedTheme === "all"
                      ? "bg-neutral-900 text-white"
                      : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
                  }`}
                >
                  全部系列
                </button>
                {themes.map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => setSelectedTheme(theme)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      selectedTheme === theme
                        ? "bg-neutral-900 text-white"
                        : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-52 sm:flex-initial">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="search"
                    placeholder="搜索编号、名称..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-neutral-200 bg-white py-1.5 pr-3 pl-8 text-xs outline-none transition focus:border-neutral-900"
                  />
                </div>

                <select
                  aria-label="筛选状态"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-600 outline-none focus:border-neutral-900"
                >
                  <option value="all">全部状态</option>
                  <option value="built">已拼展示</option>
                  <option value="boxed">盒装囤货</option>
                  <option value="disassembled">拆散收纳</option>
                  <option value="wishlist">心愿清单</option>
                </select>

                <div className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-600">
                  <SlidersHorizontal className="h-3 w-3 text-neutral-400" />
                  <select
                    aria-label="排序方式"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="bg-transparent outline-none"
                  >
                    <option value="newest">最新录入</option>
                    <option value="value-desc">估值最高</option>
                    <option value="pieces-desc">颗粒最多</option>
                    <option value="year-desc">年份最新</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Minimalist White Gallery Grid */}
            <section className="mt-7">
              {filteredSets.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-200 py-20 text-center">
                  <p className="text-sm font-medium text-neutral-700">
                    还没有匹配的乐高藏品
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    点击右上角「添加藏品」录入你的乐高，支持上传实拍照片与 3D 数模
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSets.map((set) => {
                    const statusBadge =
                      STATUS_BADGE[set.status] || STATUS_BADGE.built;
                    const delta = set.current_value - set.purchase_price;
                    const has3D = Boolean(
                      set.model_3d_url || (set.preset_3d && set.preset_3d !== "none")
                    );

                    return (
                      <article
                        key={set.id}
                        onClick={() => setInspectingSet(set)}
                        className="group cursor-pointer overflow-hidden rounded-3xl border border-neutral-200/80 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.12)]"
                      >
                        {/* Clean Studio Frame */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f8f8f6]">
                          {set.cover_image ? (
                            <img
                              src={set.cover_image}
                              alt={set.name}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                              暂无封面图
                            </div>
                          )}

                          {/* Top Minimal Pills */}
                          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                            <span className="rounded-full border border-neutral-200/80 bg-white/90 px-2.5 py-1 font-mono text-[11px] font-medium text-neutral-700 backdrop-blur-md">
                              #{set.set_number}
                            </span>
                          </div>

                          {has3D && (
                            <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full border border-neutral-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-neutral-800 backdrop-blur-md">
                              <Box className="h-3 w-3" />
                              3D
                            </div>
                          )}
                        </div>

                        {/* Card Typography */}
                        <div className="p-5">
                          <div className="flex items-center justify-between text-[11px] text-neutral-400">
                            <span>
                              {set.theme} · {set.year}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-neutral-500">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`}
                              />
                              {statusBadge.label}
                            </span>
                          </div>

                          <h3 className="mt-2 line-clamp-1 text-base font-semibold tracking-tight text-neutral-900">
                            {set.name}
                          </h3>

                          <div className="mt-4 flex items-end justify-between border-t border-neutral-100 pt-3.5">
                            <div>
                              <div className="text-[10px] text-neutral-400">
                                当前估值
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className="font-mono text-lg font-semibold text-neutral-900">
                                  {currency}
                                  {set.current_value.toLocaleString()}
                                </span>
                                {delta !== 0 && (
                                  <span
                                    className={`font-mono text-[11px] ${
                                      delta > 0
                                        ? "text-emerald-600"
                                        : "text-rose-500"
                                    }`}
                                  >
                                    {delta > 0 ? "+" : ""}
                                    {delta.toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="text-[10px] text-neutral-400">
                                颗粒数
                              </div>
                              <div className="font-mono text-xs font-medium text-neutral-600">
                                {set.pieces.toLocaleString()} pcs
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Modals */}
      <SetDetailModal
        set={inspectingSet}
        currency={currency}
        onClose={() => setInspectingSet(null)}
        onEdit={(set) => {
          setInspectingSet(null);
          setEditingSet(set);
          setFormOpen(true);
        }}
        onDelete={handleDelete}
        onPhotoAdded={(updated) => {
          setInspectingSet(updated);
          refreshData();
        }}
      />

      <SetFormModal
        open={formOpen}
        editingSet={editingSet}
        currency={currency}
        onClose={() => setFormOpen(false)}
        onSaved={refreshData}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaved={(updated) => setSettings(updated)}
      />
    </div>
  );
}
