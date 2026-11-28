import type { Metadata } from "next";
import AvatarLab from "./AvatarLab";

export const metadata: Metadata = {
  title: "Avatar lab",
  robots: { index: false, follow: false },
};

export default function AvatarLabPage() {
  return <AvatarLab />;
}
