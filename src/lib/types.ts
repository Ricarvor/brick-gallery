export type SetStatus = "built" | "boxed" | "disassembled" | "wishlist";

export type Preset3DType = "porsche-rexy" | "iron-man" | "classic-brick" | "none";

export interface LegoSet {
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
  status: SetStatus;
  purchase_date: string;
  location: string;
  notes: string;
  cover_image: string;
  photos: string[];
  model_3d_url: string;
  preset_3d: Preset3DType;
  accent_color: string;
  created_at: string;
  updated_at: string;
}

export interface LegoSetInput {
  set_number: string;
  name: string;
  theme: string;
  year: number;
  pieces: number;
  purchase_price: number;
  msrp: number;
  current_value: number;
  currency?: string;
  status: SetStatus;
  purchase_date?: string;
  location?: string;
  notes?: string;
  cover_image?: string;
  photos?: string[];
  model_3d_url?: string;
  preset_3d?: Preset3DType;
  accent_color?: string;
}

export interface CollectionStats {
  totalSets: number;
  totalPieces: number;
  totalPurchaseCost: number;
  totalCurrentValue: number;
  totalMsrp: number;
  valueDelta: number;
  valueDeltaPercent: number;
  modelsWith3D: number;
  byTheme: Record<string, number>;
  byStatus: Record<SetStatus, number>;
}

export interface GallerySettings {
  gallery_title: string;
  gallery_subtitle: string;
  currency: string;
  rebrickable_api_key: string;
}
