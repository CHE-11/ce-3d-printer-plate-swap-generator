import SwapModHome from "@/components/SwapModHome/SwapModHome";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "CE | 3D Swap Generator" },
  description: "Generate .aswap.3mf files for multi-plate 3d printing.",
};

export default function Page() {
  return <SwapModHome />;
}
