import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the ink signpost on the yellow tile, one blue arrow board (no fonts needed). */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#ffd60a",
      }}
    >
      <svg width={128} height={128} viewBox="0 0 32 32">
        <rect x="14.6" y="3" width="2.8" height="25" rx="1.4" fill="#0a0a0a" />
        <path d="M6.5 6h15l4 3.75-4 3.75h-15Z" fill="#0a0a0a" />
        <path
          d="M25.5 15.5h-15l-4 3.75 4 3.75h15Z"
          fill="#5cb8ff"
          stroke="#0a0a0a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="10.5" y="27" width="11" height="2.4" rx="1.2" fill="#0a0a0a" />
      </svg>
    </div>,
    size,
  );
}
