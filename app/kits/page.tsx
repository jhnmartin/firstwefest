import type { Metadata } from "next";
import { KitBuilder } from "@/components/kits/KitBuilder";

export const metadata: Metadata = {
  title: "Kits — FirstWeFest",
  robots: { index: false },
};

export default function KitsPage() {
  return <KitBuilder />;
}
