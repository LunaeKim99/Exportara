import sectors from "@seed/sectors.json";
import type { Listing } from "@exportara/matching";
export type { Listing };
export { sectors };
export const english = [
  "Food & beverages",
  "Coffee, tea & spices",
  "Furniture & rattan",
  "Textiles & fashion",
  "Crafts & decor",
  "Personal care",
  "Seafood",
  "Other products",
];
export const details = [
  [
    "Catat komposisi, alergen dan masa simpan",
    "Periksa izin edar dan ketentuan label",
  ],
  [
    "Catat kadar air dan kelas mutu",
    "Periksa dokumen karantina untuk tujuan ekspor",
  ],
  [
    "Dokumentasikan asal kayu atau rotan",
    "Ukur volume dan periksa perlakuan kemasan kayu",
  ],
  [
    "Cantumkan komposisi serat dan ukuran",
    "Siapkan label perawatan dan data pewarna",
  ],
  [
    "Uji kemasan terhadap benturan",
    "Catat bahan dan hasil uji keamanan yang relevan",
  ],
  [
    "Siapkan daftar bahan dan spesifikasi",
    "Periksa dokumen keamanan dan izin produk",
  ],
  [
    "Catat asal bahan dan proses pengeringan",
    "Periksa dokumen kesehatan dan mutu",
  ],
  [],
];
export function questions(id: string) {
  const index = sectors.findIndex((s) => s.id === id);
  return [
    "Periksa dokumen usaha dan pajak",
    "Konfirmasi kode HS produk",
    "Catat kapasitas produksi",
    "Hitung harga FOB",
    "Siapkan kemasan ekspor",
    "Siapkan label berbahasa Inggris",
    ...(index === -1 ? [] : details[index]),
  ];
}
export type Role = "umkm" | "buyer";
export interface Account {
  source?: string;
  id: string;
  name: string;
  role: Role;
  profile: Listing | null;
  updated: string;
}
export interface Proposal {
  id: string;
  seller: string;
  buyer: string;
  fromName: string;
  toName: string;
  snapshot: Listing;
  quantity: number;
  message: string;
  status: string;
  feedback: string;
  created: string;
}
export interface State {
  referenceError?: boolean;
  me: Account;
  demo: boolean;
  members: Account[];
  offers: Proposal[];
}
export const destination = (role: Role) =>
  role === "buyer" ? "/buyer" : "/dashboard";
export function empty(sector = "agriculture"): Listing {
  return {
    sector,
    product: "",
    description: "",
    hs: "",
    country: "",
    port: "",
    certifications: "",
    price: 0,
    maxPrice: 0,
    volume: 0,
    unit: "kg",
    checks: [],
  };
}
export async function request(body?: object) {
  const res = await fetch(
    "/api/workspace",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}
export async function demo(role: Role, sector?: string) {
  try {
    await request({ action: "demo", role, sector });
    location.assign(destination(role));
  } catch (e) {
    alert((e as Error).message);
  }
}
