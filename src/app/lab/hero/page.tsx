import type { Metadata } from "next";
import HeroLab from "./HeroLab";

export const metadata: Metadata = {
  title: "Hero lab",
  robots: { index: false, follow: false },
};

export default function HeroLabPage() {
  return <HeroLab />;
}
