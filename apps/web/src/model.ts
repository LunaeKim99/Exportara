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
export interface ChatCounterpart {
  id: string;
  name: string;
  role: Role;
  simulated: boolean;
}
export interface ChatRoom {
  id: string;
  counterpart: ChatCounterpart;
  updated: string;
  unread: number;
  last: string;
}
export interface ChatMessage {
  id: string;
  sender: string;
  role: Role;
  body: string;
  created: string;
  simulated: boolean;
}
export interface DealReview {
  id: string;
  rating: number;
  body: string;
  created: string;
}
export interface DealView {
  id: string;
  room: string;
  status: "pending" | "agreed";
  buyerAgreed: boolean;
  supplierAgreed: boolean;
  /** The supplier is a reference profile without an account. */
  simulated: boolean;
  review: DealReview | null;
  updated: string;
}
export interface ReviewSummary {
  id: string;
  average: number;
  count: number;
}
export interface ChatDetail {
  room: ChatRoom;
  messages: ChatMessage[];
  deal: DealView | null;
  serverTime: string;
}
export interface State {
  referenceError?: boolean;
  me: Account;
  demo: boolean;
  members: Account[];
  offers: Proposal[];
  ratings?: ReviewSummary[];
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
async function chatFetch<T>(body?: object, search = ""): Promise<T> {
  const res = await fetch(
    "/api/chat" + search,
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
  return result as T;
}
export const chatRooms = () => chatFetch<{ rooms: ChatRoom[] }>();
export const chatRoom = (id: string) =>
  chatFetch<ChatDetail>(undefined, "?room=" + encodeURIComponent(id));
export const chatConsult = (counterpart: string) =>
  chatFetch<{ room: string }>({ action: "consult", counterpart });
export const chatSend = (room: string, body: string) =>
  chatFetch<ChatDetail>({ action: "message", room, body });
export const chatDeal = (room: string) =>
  chatFetch<{ deal: DealView | null }>({ action: "deal", room });
export const chatAgree = (room: string) =>
  chatFetch<ChatDetail>({ action: "agree", room });
export const chatReview = (room: string, rating: number, body: string) =>
  chatFetch<ChatDetail>({ action: "review", room, rating, body });
export async function demo(role: Role, sector?: string) {
  try {
    await request({ action: "demo", role, sector });
    location.assign(destination(role));
  } catch (e) {
    alert((e as Error).message);
  }
}
