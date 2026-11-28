import type { Metadata } from "next";

// Dev-only showcase for the 3D layer. Never indexed.
export const metadata: Metadata = {
  title: "3D lab",
  robots: { index: false, follow: false },
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
