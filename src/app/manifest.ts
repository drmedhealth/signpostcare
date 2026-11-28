import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: "Free, anonymous intake and care-navigation bots for every specialty.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    categories: ["health", "medical"],
    background_color: "#faf7ef",
    theme_color: "#faf7ef",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
