import { ImageResponse } from "next/og";
import { PACKS } from "@/core/packs";
import { specialtyBots } from "@/lib/packs";

export const dynamic = "force-static";
export const alt = "SignpostCare: free intake and care-navigation bots for every specialty";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0a0a0a";
const PAPER = "#faf7ef";
const YELLOW = "#ffd60a";
const BLUE = "#5cb8ff";
const PINK = "#ff85bd";
const MUTED = "#57534b";

/** Signpost mark drawn with satori-supported SVG (no external assets or fonts). */
function Mark({ px }: { px: number }) {
  return (
    <div
      style={{
        width: px,
        height: px,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: YELLOW,
        border: `3px solid ${INK}`,
        borderRadius: px * 0.28,
        boxShadow: `4px 4px 0 ${PINK}`,
      }}
    >
      <svg width={px * 0.66} height={px * 0.66} viewBox="0 0 32 32">
        <rect x="14.6" y="3" width="2.8" height="25" rx="1.4" fill={INK} />
        <path d="M6.5 6h15l4 3.75-4 3.75h-15Z" fill={INK} />
        <path
          d="M25.5 15.5h-15l-4 3.75 4 3.75h15Z"
          fill={BLUE}
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="10.5" y="27" width="11" height="2.4" rx="1.2" fill={INK} />
      </svg>
    </div>
  );
}

/** Social preview in the Paper & Ink style, rendered once at build time with the built-in font. */
export default function OpenGraphImage() {
  const chips = specialtyBots()
    .slice(0, 9)
    .map((b) => b.specialty.name.replace(/ \(.*\)$/, ""));
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: PAPER,
        backgroundImage: `linear-gradient(#efe9db 1px, transparent 1px), linear-gradient(90deg, #efe9db 1px, transparent 1px)`,
        backgroundSize: "56px 56px",
        color: INK,
        fontFamily: "sans-serif",
        padding: "64px 72px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark px={60} />
          <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>SignpostCare</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 44,
            fontSize: 66,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: -2.5,
          }}
        >
          <span>Free intake &amp; care-</span>
          <span style={{ display: "flex" }}>
            <span style={{ background: `linear-gradient(transparent 62%, ${BLUE} 62%)` }}>
              navigation
            </span>
            &nbsp;bots for
          </span>
          <span style={{ display: "flex" }}>
            <span
              style={{
                background: YELLOW,
                padding: "0 12px",
                borderRadius: 8,
                boxShadow: `5px 5px 0 ${INK}`,
              }}
            >
              every specialty.
            </span>
          </span>
        </div>
        <div style={{ marginTop: 36, fontSize: 26, color: MUTED, lineHeight: 1.4 }}>
          Patients tap a few answers and learn where to go and how soon. Anonymous. Nothing saved.
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 64,
          top: 96,
          width: 340,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          padding: 24,
          background: "#ffffff",
          border: `3px solid ${INK}`,
          borderRadius: 24,
          boxShadow: `12px 12px 0 ${PINK}`,
        }}
      >
        <div style={{ fontSize: 18, color: MUTED, fontFamily: "monospace" }}>
          {`// ${PACKS.length} free bots`}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {chips.map((c, i) => (
            <div
              key={c}
              style={{
                display: "flex",
                padding: "8px 14px",
                borderRadius: 999,
                fontSize: 19,
                fontWeight: 700,
                border: `2px solid ${i < 3 ? INK : "#c9c0aa"}`,
                // The first three chips show the brand trio; the rest stay plain.
                background: [YELLOW, BLUE, PINK][i] ?? "#ffffff",
              }}
            >
              {c}
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 10,
            padding: "14px 18px",
            borderRadius: 14,
            background: INK,
            color: PAPER,
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          See: Dermatology · within days
        </div>
      </div>
    </div>,
    size,
  );
}
