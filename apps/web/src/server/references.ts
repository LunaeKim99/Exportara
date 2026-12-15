import { parse } from "csv-parse/sync";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

export function references(demo: boolean): Account[] {
  if (demo) return simulated();
  const file = resolve(process.cwd(), "../../data/seed/buyers/profiles.csv");
  const rows: Record<string, string>[] = parse(readFileSync(file), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  });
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
