import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  CollectionStats,
  GallerySettings,
  LegoSet,
  LegoSetInput,
  Preset3DType,
  SetStatus,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "brickgallery.db");

interface LegoSetRow {
  id: number;
  set_number: string;
  name: string;
  theme: string;
  year: number;
  pieces: number;
  purchase_price: number;
  msrp: number;
  current_value: number;
  currency: string;
  status: string;
  purchase_date: string;
  location: string;
  notes: string;
  cover_image: string;
  photos_json: string;
  model_3d_url: string;
  preset_3d: string;
  accent_color: string;
  created_at: string;
  updated_at: string;
}

const globalForDb = globalThis as unknown as { __brickGalleryDb?: DatabaseSync };

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS lego_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      set_number TEXT NOT NULL,
      name TEXT NOT NULL,
      theme TEXT NOT NULL DEFAULT 'Other',
      year INTEGER NOT NULL DEFAULT 2025,
      pieces INTEGER NOT NULL DEFAULT 0,
      purchase_price REAL NOT NULL DEFAULT 0,
      msrp REAL NOT NULL DEFAULT 0,
      current_value REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT '¥',
      status TEXT NOT NULL DEFAULT 'built',
      purchase_date TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      photos_json TEXT NOT NULL DEFAULT '[]',
      model_3d_url TEXT NOT NULL DEFAULT '',
      preset_3d TEXT NOT NULL DEFAULT 'classic-brick',
      accent_color TEXT NOT NULL DEFAULT '#111111',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const defaultSettings: Record<string, string> = {
    gallery_title: "BrickGallery",
    gallery_subtitle: "Personal LEGO Archive & 3D Showroom",
    currency: "¥",
    rebrickable_api_key: "",
  };

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM lego_sets").get() as {
    cnt: number;
  };
  if (countRow.cnt === 0) {
    seedInitialSets(db);
  }
}

function seedInitialSets(db: DatabaseSync) {
  const insert = db.prepare(`
    INSERT INTO lego_sets (
      set_number, name, theme, year, pieces,
      purchase_price, msrp, current_value, currency,
      status, purchase_date, location, notes,
      cover_image, photos_json, model_3d_url, preset_3d, accent_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insert.run(
    "42224",
    "保时捷 911 GT3 R REXY AO Racing（绿恐龙）",
    "Technic 机械组",
    2026,
    1313,
    1199,
    1299,
    1350,
    "¥",
    "built",
    "2026-08-15",
    "书房展示柜 A1",
    "AO Racing 经典霸王龙涂装绿恐龙 911！醒目的亮绿车身配恐龙牙齿细节和大尾翼，机械组颜值担当。",
    "/samples/porsche-rexy.svg",
    JSON.stringify(["/samples/porsche-rexy.svg"]),
    "",
    "porsche-rexy",
    "#22c55e"
  );

  insert.run(
    "76206",
    "钢铁侠人偶（Iron Man Figure）",
    "Marvel 漫威",
    2022,
    381,
    349,
    399,
    420,
    "¥",
    "built",
    "2025-11-20",
    "桌面展台 B2",
    "经典红金配色战甲，胸口配备方舟反应堆，四肢关节可动，摆在桌面上非常有气场。",
    "/samples/iron-man.svg",
    JSON.stringify(["/samples/iron-man.svg"]),
    "",
    "iron-man",
    "#dc2626"
  );
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__brickGalleryDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    initSchema(db);
    globalForDb.__brickGalleryDb = db;
  }
  return globalForDb.__brickGalleryDb;
}

function rowToLegoSet(row: LegoSetRow): LegoSet {
  let photos: string[] = [];
  try {
    const parsed = JSON.parse(row.photos_json || "[]");
    if (Array.isArray(parsed)) {
      photos = parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    photos = [];
  }

  return {
    id: row.id,
    set_number: row.set_number,
    name: row.name,
    theme: row.theme,
    year: row.year,
    pieces: row.pieces,
    purchase_price: row.purchase_price,
    msrp: row.msrp,
    current_value: row.current_value,
    currency: row.currency || "¥",
    status: (row.status as SetStatus) || "built",
    purchase_date: row.purchase_date || "",
    location: row.location || "",
    notes: row.notes || "",
    cover_image: row.cover_image || "",
    photos,
    model_3d_url: row.model_3d_url || "",
    preset_3d: (row.preset_3d as Preset3DType) || "classic-brick",
    accent_color: row.accent_color || "#111111",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function listSets(): LegoSet[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM lego_sets ORDER BY id DESC")
    .all() as unknown as LegoSetRow[];
  return rows.map(rowToLegoSet);
}

export function getSetById(id: number): LegoSet | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM lego_sets WHERE id = ?")
    .get(id) as unknown as LegoSetRow | undefined;
  return row ? rowToLegoSet(row) : null;
}

export function createSet(input: LegoSetInput): LegoSet {
  const db = getDb();
  const photos = Array.isArray(input.photos) ? input.photos : [];
  const cover = input.cover_image || photos[0] || "";

  const stmt = db.prepare(`
    INSERT INTO lego_sets (
      set_number, name, theme, year, pieces,
      purchase_price, msrp, current_value, currency,
      status, purchase_date, location, notes,
      cover_image, photos_json, model_3d_url, preset_3d, accent_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    input.set_number.trim(),
    input.name.trim(),
    input.theme.trim() || "Other",
    Number(input.year) || new Date().getFullYear(),
    Number(input.pieces) || 0,
    Number(input.purchase_price) || 0,
    Number(input.msrp) || 0,
    Number(input.current_value) || Number(input.purchase_price) || 0,
    input.currency || "¥",
    input.status || "built",
    input.purchase_date || "",
    input.location || "",
    input.notes || "",
    cover,
    JSON.stringify(photos),
    input.model_3d_url || "",
    input.preset_3d || "classic-brick",
    input.accent_color || "#111111"
  );

  const created = getSetById(Number(result.lastInsertRowid));
  if (!created) {
    throw new Error("Failed to load newly created LEGO set");
  }
  return created;
}

export function updateSet(
  id: number,
  patch: Partial<LegoSetInput>
): LegoSet | null {
  const existing = getSetById(id);
  if (!existing) return null;

  const db = getDb();
  const photos = patch.photos !== undefined ? patch.photos : existing.photos;
  const cover =
    patch.cover_image !== undefined
      ? patch.cover_image
      : existing.cover_image || photos[0] || "";

  db.prepare(`
    UPDATE lego_sets SET
      set_number = ?,
      name = ?,
      theme = ?,
      year = ?,
      pieces = ?,
      purchase_price = ?,
      msrp = ?,
      current_value = ?,
      currency = ?,
      status = ?,
      purchase_date = ?,
      location = ?,
      notes = ?,
      cover_image = ?,
      photos_json = ?,
      model_3d_url = ?,
      preset_3d = ?,
      accent_color = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    patch.set_number !== undefined ? patch.set_number.trim() : existing.set_number,
    patch.name !== undefined ? patch.name.trim() : existing.name,
    patch.theme !== undefined ? patch.theme.trim() : existing.theme,
    patch.year !== undefined ? Number(patch.year) : existing.year,
    patch.pieces !== undefined ? Number(patch.pieces) : existing.pieces,
    patch.purchase_price !== undefined
      ? Number(patch.purchase_price)
      : existing.purchase_price,
    patch.msrp !== undefined ? Number(patch.msrp) : existing.msrp,
    patch.current_value !== undefined
      ? Number(patch.current_value)
      : existing.current_value,
    patch.currency !== undefined ? patch.currency : existing.currency,
    patch.status !== undefined ? patch.status : existing.status,
    patch.purchase_date !== undefined
      ? patch.purchase_date
      : existing.purchase_date,
    patch.location !== undefined ? patch.location : existing.location,
    patch.notes !== undefined ? patch.notes : existing.notes,
    cover,
    JSON.stringify(photos),
    patch.model_3d_url !== undefined ? patch.model_3d_url : existing.model_3d_url,
    patch.preset_3d !== undefined ? patch.preset_3d : existing.preset_3d,
    patch.accent_color !== undefined ? patch.accent_color : existing.accent_color,
    id
  );

  return getSetById(id);
}

export function deleteSet(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM lego_sets WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function computeStats(sets: LegoSet[]): CollectionStats {
  const ownedSets = sets.filter((s) => s.status !== "wishlist");
  const totalPieces = ownedSets.reduce((sum, s) => sum + (s.pieces || 0), 0);
  const totalPurchaseCost = ownedSets.reduce(
    (sum, s) => sum + (s.purchase_price || 0),
    0
  );
  const totalCurrentValue = ownedSets.reduce(
    (sum, s) => sum + (s.current_value || 0),
    0
  );
  const totalMsrp = ownedSets.reduce((sum, s) => sum + (s.msrp || 0), 0);
  const valueDelta = totalCurrentValue - totalPurchaseCost;
  const valueDeltaPercent =
    totalPurchaseCost > 0 ? (valueDelta / totalPurchaseCost) * 100 : 0;

  const byTheme: Record<string, number> = {};
  const byStatus: Record<SetStatus, number> = {
    built: 0,
    boxed: 0,
    disassembled: 0,
    wishlist: 0,
  };

  let modelsWith3D = 0;

  for (const s of sets) {
    byTheme[s.theme] = (byTheme[s.theme] || 0) + 1;
    if (s.status in byStatus) {
      byStatus[s.status] += 1;
    }
    if (s.model_3d_url || (s.preset_3d && s.preset_3d !== "none")) {
      modelsWith3D += 1;
    }
  }

  return {
    totalSets: ownedSets.length,
    totalPieces,
    totalPurchaseCost,
    totalCurrentValue,
    totalMsrp,
    valueDelta,
    valueDeltaPercent,
    modelsWith3D,
    byTheme,
    byStatus,
  };
}

export function getSettings(): GallerySettings {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM app_settings")
    .all() as unknown as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return {
    gallery_title: map.gallery_title || "BrickGallery",
    gallery_subtitle: map.gallery_subtitle || "Personal LEGO Archive & 3D Showroom",
    currency: map.currency || "¥",
    rebrickable_api_key: map.rebrickable_api_key || "",
  };
}

export function updateSettings(patch: Partial<GallerySettings>): GallerySettings {
  const db = getDb();
  const upsert = db.prepare(
    "INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  for (const [key, value] of Object.entries(patch)) {
    if (typeof value === "string") {
      upsert.run(key, value);
    }
  }
  return getSettings();
}
