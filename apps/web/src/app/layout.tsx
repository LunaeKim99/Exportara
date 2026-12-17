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
import "@/styles/markets.css";
export const metadata: Metadata = {
  title: "EXPORTARA · Kesiapan ekspor UMKM",
  description:
    "Cek kesiapan ekspor, temukan pembeli dan ajukan penawaran melalui EXPORTARA.",
};
// Applies the saved theme before paint so dark mode never flashes light.
// Wrapped in try/catch because localStorage can throw in private/embedded modes.
const THEME_SCRIPT = `try{var d=localStorage.theme==='dark'||(!('theme' in localStorage)&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}try{if(localStorage.getItem('exportara-rail')==='collapsed')document.documentElement.dataset.rail='collapsed'}catch(e){}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
