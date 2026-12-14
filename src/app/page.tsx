import { BrickGalleryApp } from "@/components/BrickGalleryApp";
import { computeStats, getSettings, listSets } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const sets = listSets();
  const stats = computeStats(sets);
  const settings = getSettings();

  return (
    <BrickGalleryApp
      initialSets={sets}
      initialStats={stats}
      initialSettings={settings}
    />
  );
}
