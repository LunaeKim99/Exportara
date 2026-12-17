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
        "brief",
        "suppliers",
        "proposals",
        "samples",
        "account",
        "chat",
      ].includes(
        tab[0],
      ))
  )
    notFound();
  return <Workspace role="buyer" tab={tab?.[0] ?? ""} />;
}
