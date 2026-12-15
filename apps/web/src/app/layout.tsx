import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/newsreader/standard.css";
import "@/styles/tokens.css";
import "@/styles/site.css";
import "@/styles/workspace.css";
import "@/styles/kesiapan.css";
import "@/styles/catalog.css";
import "@/styles/chat.css";
import "@/styles/redesign.css";
export const metadata: Metadata = {
  title: "EXPORTARA · Kesiapan ekspor UMKM",
  description:
    "Cek kesiapan ekspor, temukan pembeli dan ajukan penawaran melalui EXPORTARA.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
