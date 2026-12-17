import Workspace from "@/components/Workspace";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ tab?: string[] }>;
}) {
  const { tab } = await params;
  if (
    tab &&
    (tab.length > 1 ||
      ![
        "kesiapan",
        "pembeli",
        "penawaran",
        "dokumen",
        "pasar",
        "chat",
      ].includes(
        tab[0],
      ))
  )
    notFound();
  return <Workspace role="umkm" tab={tab?.[0] ?? ""} />;
}
