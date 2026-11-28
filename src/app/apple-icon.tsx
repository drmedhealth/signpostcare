import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the ink compass on the yellow tile, blue hub (no fonts needed). */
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
        <circle cx="16" cy="16" r="12.5" fill="none" stroke="#0a0a0a" strokeWidth="2.4" />
        <path d="M16 6.5 19.4 16 16 25.5 12.6 16Z" fill="#0a0a0a" />
        <circle cx="16" cy="16" r="2.1" fill="#5cb8ff" />
      </svg>
    </div>,
    size,
  );
}
