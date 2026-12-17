import { parse } from "csv-parse/sync";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Account, empty, sectors } from "@/model";
import { sample } from "./demo";

// Clearly labelled simulation used for demo mode, and as the fallback when the
// curated live CSV has no buyer rows yet. Never presented as real buyer data.
function simulated(): Account[] {
  return sectors.flatMap(({ id }) =>
    ["Singapore", "Australia", "Germany", "Canada"].map((country, i) => ({
      id: "ref-" + id + i,
      name: "Simulasi · " + country,
      role: "buyer" as const,
      updated: "",
      source: "simulasi",
      profile: {
        ...sample(id, true),
        country,
        volume: [160, 200, 320, 240][i],
        price: 3,
        maxPrice: [7, 5, 4, 6][i],
        certifications: i === 3 ? "ISO 9001" : "",
      },
    })),
  );
}

const relative = join("data", "seed", "buyers", "profiles.csv");
// Resolve from the repo root regardless of the process cwd (apps/web, the
// monorepo root or a deploy directory). Falls back to the historical path so
// a missing file still produces an informative error.
function csvPath() {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = join(dir, relative);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(process.cwd(), "../../", relative);
}
let cache: { key: string; rows: Record<string, string>[] } | null = null;
function csvRows(): Record<string, string>[] {
  const file = csvPath();
  const stat = statSync(file);
  const key = `${file}:${stat.mtimeMs}:${stat.size}`;
  if (cache?.key === key) return cache.rows;
  const rows: Record<string, string>[] = parse(readFileSync(file), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  });
  cache = { key, rows };
  return rows;
}

export function references(demo: boolean): Account[] {
  if (demo) return simulated();
  const rows = csvRows();
  if (!rows.length) return simulated();
  return rows.map((r, i) => {
    const volume = Number(r.volume),
      price = Number(r.price),
      maxPrice = Number(r.maxPrice);
    if (
      !r.name ||
      !r.product ||
      !r.description ||
      !r.country ||
      !r.source?.startsWith("https://") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.checked) ||
      !/^\d{6}$/.test(r.hs) ||
      !sectors.some((s) => s.id === r.sector) ||
      !["kg", "m", "pcs", "L"].includes(r.unit) ||
      !Number.isSafeInteger(volume) ||
      volume <= 0 ||
      !(price > 0 && maxPrice >= price && Number.isFinite(maxPrice))
    )
      throw Error("Invalid buyer CSV row " + (i + 2));
    return {
      id: "ref-" + i,
      name: r.name,
      role: "buyer",
      source: r.source,
      updated: r.checked,
      profile: {
        ...empty(r.sector),
        country: r.country,
        product: r.product,
        description: r.description,
        hs: r.hs,
        unit: r.unit,
        volume,
        price,
        maxPrice,
        certifications: r.certifications || "",
      },
    };
  });
}
