"use client";

import { useId } from "react";
import { PALETTE } from "../palette";
import type { AvatarMood } from "./types";

export interface AvatarFallbackProps {
  mood: AvatarMood;
  accent?: string;
  progress?: number;
  reducedMotion?: boolean;
  className?: string;
  label?: string;
}

/*
 * Scoped CSS for the 2D companion. Colours are SVG attributes, so the avatar
 * still renders correctly (static) where a strict CSP blocks inline styles;
 * only the animation lives here. Rendered inline (not hoisted) so it also
 * applies inside the widget's Shadow DOM.
 */
const CSS = `
.cc-av{position:relative;display:block;width:100%;height:100%;aspect-ratio:1}
.cc-av svg{width:100%;height:100%;overflow:visible}
.cc-av .cc-float,.cc-av .cc-pop,.cc-av .cc-body,.cc-av .cc-orb,.cc-av .cc-eye,.cc-av .cc-halo,.cc-av .cc-ripple,.cc-av .cc-spark,.cc-av .cc-eyes{transform-box:fill-box;transform-origin:center}
.cc-av .cc-body{animation:cc-breathe 4.2s ease-in-out infinite}
.cc-av .cc-float{animation:cc-bob 6s ease-in-out infinite}
.cc-av .cc-ring{transform-box:view-box;transform-origin:60px 60px;animation:cc-spin 40s linear infinite}
.cc-av .cc-eyes{transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.cc-av .cc-eye{animation:cc-blink 5.3s infinite;transition:transform .4s,opacity .3s}
.cc-av .cc-happy{opacity:0;transition:opacity .3s}
.cc-av .cc-halo,.cc-av .cc-ripple,.cc-av .cc-dots,.cc-av .cc-spark{opacity:0;transition:opacity .4s}
.cc-av .cc-core-stop{transition:stop-color .8s}
.cc-av .cc-progress{transition:stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1),stroke .8s}
.cc-av--greeting .cc-pop{animation:cc-pop .9s cubic-bezier(.34,1.56,.64,1) both}
.cc-av--greeting .cc-spark,.cc-av--celebrating .cc-spark{animation:cc-spark 1.4s ease-out both}
.cc-av--listening .cc-eye{animation:none;transform:scale(1.15)}
.cc-av--listening .cc-ring{animation-duration:120s}
.cc-av--thinking .cc-eyes{transform:translate(-4px,-5px)}
.cc-av--thinking .cc-dots{opacity:1;transform-box:view-box;transform-origin:60px 60px;animation:cc-spin 1.2s linear infinite}
.cc-av--speaking .cc-ripple{animation:cc-ripple 1.6s ease-out infinite}
.cc-av--speaking .cc-ripple.r2{animation-delay:.8s}
.cc-av--speaking .cc-orb{animation:cc-talk .38s ease-in-out infinite alternate}
.cc-av--concerned .cc-halo{opacity:1;animation:cc-halo 3.2s ease-in-out infinite}
.cc-av--concerned .cc-eye{animation:none}
.cc-av--concerned .cc-eye.l{transform:rotate(-14deg) scaleY(.82)}
.cc-av--concerned .cc-eye.r{transform:rotate(14deg) scaleY(.82)}
.cc-av--concerned .cc-body{animation-duration:7s}
.cc-av--celebrating .cc-eye{opacity:0;animation:none}
.cc-av--celebrating .cc-happy{opacity:1}
.cc-av--celebrating .cc-ring{animation:cc-spin 2.4s cubic-bezier(.2,.8,.2,1) 1}
.cc-av--celebrating .cc-pop{animation:cc-hop .7s cubic-bezier(.34,1.56,.64,1) both}
@keyframes cc-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}
@keyframes cc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes cc-spin{to{transform:rotate(360deg)}}
@keyframes cc-blink{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.08)}}
@keyframes cc-pop{0%{transform:scale(0)}100%{transform:scale(1)}}
@keyframes cc-hop{0%{transform:scale(1)}40%{transform:scale(1.08) translateY(-3px)}100%{transform:scale(1)}}
@keyframes cc-spark{0%{opacity:0;transform:scale(.2)}30%{opacity:1}100%{opacity:0;transform:scale(1.5)}}
@keyframes cc-ripple{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.45)}}
@keyframes cc-talk{to{transform:scale(1.035)}}
@keyframes cc-halo{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.85;transform:scale(1.06)}}
.cc-av--rm *,.cc-av--rm *::before{animation:none!important}
.cc-av--rm .cc-dots,.cc-av--rm .cc-halo{opacity:1}
@media (prefers-reduced-motion:reduce){.cc-av *{animation:none!important}}
`;

const TICKS = 40;
const RING_R = 54;
const RING_C = 2 * Math.PI * RING_R;
const SPARKS = [0, 60, 120, 180, 240, 300];

/** Ink eyes on a light orb (the default yellow), white eyes on a dark brand colour. */
function eyeColor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.55 ? PALETTE.dark.ink : "#ffffff";
}

/**
 * 2D companion: the same character and moods in SVG + CSS. Used for
 * `quality: "off"`, when WebGL2 is missing or fails, and as the lazy-load
 * placeholder, so the bot never shows an empty hole.
 */
export default function AvatarFallback({
  mood,
  accent,
  progress = 0,
  reducedMotion = false,
  className,
  label,
}: AvatarFallbackProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pal = PALETTE.dark;
  const concerned = mood === "concerned";
  const a = concerned ? pal.alert : (accent ?? pal.core);
  const b = concerned ? "#c0476a" : pal.core2;
  const p = Math.min(Math.max(progress, 0), 1);
  const eye = eyeColor(a);

  return (
    <div
      className={["cc-av", `cc-av--${mood}`, reducedMotion ? "cc-av--rm" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <style>{CSS}</style>
      <svg viewBox="0 0 120 120" focusable="false">
        <defs>
          <radialGradient id={`${id}c`} cx="45%" cy="40%" r="62%">
            <stop className="cc-core-stop" offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop className="cc-core-stop" offset="28%" stopColor={a} />
            <stop className="cc-core-stop" offset="78%" stopColor={b} />
            <stop className="cc-core-stop" offset="100%" stopColor={b} stopOpacity="0.35" />
          </radialGradient>
          <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor={a} stopOpacity="0.38" />
            <stop offset="100%" stopColor={a} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="cc-float">
          <g className="cc-pop">
            <circle cx="60" cy="60" r="58" fill={`url(#${id}g)`} />
            <circle
              className="cc-halo"
              cx="60"
              cy="60"
              r="47"
              fill="none"
              stroke={pal.alert}
              strokeWidth="3"
              strokeOpacity="0.55"
            />
            <circle
              className="cc-ripple"
              cx="60"
              cy="60"
              r="38"
              fill="none"
              stroke={a}
              strokeWidth="1.5"
            />
            <circle
              className="cc-ripple r2"
              cx="60"
              cy="60"
              r="38"
              fill="none"
              stroke={a}
              strokeWidth="1.5"
            />

            <g className="cc-ring">
              <circle
                cx="60"
                cy="60"
                r={RING_R}
                fill="none"
                stroke={a}
                strokeOpacity="0.45"
                strokeWidth="3"
                strokeDasharray={`1.2 ${RING_C / TICKS - 1.2}`}
              />
            </g>
            <circle
              className="cc-progress"
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke={a}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C * (1 - p)}
              transform="rotate(-90 60 60)"
              opacity={p > 0 ? 1 : 0}
            />
            <path d="M56 1.5 L64 1.5 L60 7 Z" fill={a} />

            <g className="cc-body">
              <circle className="cc-orb" cx="60" cy="60" r="36" fill={`url(#${id}c)`} />
              <circle
                cx="60"
                cy="60"
                r="36"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <ellipse
                cx="47"
                cy="43"
                rx="11"
                ry="6.5"
                fill={`url(#${id}s)`}
                transform="rotate(-32 47 43)"
              />
              {/* Pink cheeks: brand warmth; hidden when concerned (no pink near alerts). */}
              {!concerned && (
                <g className="cc-blush" fill={pal.pink} opacity="0.75">
                  <ellipse cx="41" cy="70" rx="5.5" ry="3.4" />
                  <ellipse cx="79" cy="70" rx="5.5" ry="3.4" />
                </g>
              )}
              <g className="cc-eyes">
                <rect
                  className="cc-eye l"
                  x="45.5"
                  y="53"
                  width="8"
                  height="15"
                  rx="4"
                  fill={eye}
                />
                <rect
                  className="cc-eye r"
                  x="66.5"
                  y="53"
                  width="8"
                  height="15"
                  rx="4"
                  fill={eye}
                />
                <path
                  className="cc-happy"
                  d="M44 63 Q49.5 54 55 63 M65 63 Q70.5 54 76 63"
                  fill="none"
                  stroke={eye}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
              </g>
            </g>

            <g className="cc-dots">
              <circle cx="60" cy="14" r="3" fill={a} />
              <circle cx="47" cy="18" r="2.4" fill={a} opacity="0.7" />
              <circle cx="37" cy="26" r="1.8" fill={a} opacity="0.45" />
            </g>

            {SPARKS.map((deg, i) => {
              const r = (deg * Math.PI) / 180;
              // Rounded so server and client serialise identical path strings.
              const x = Math.round((60 + Math.cos(r) * 50) * 100) / 100;
              const y = Math.round((60 + Math.sin(r) * 50) * 100) / 100;
              // Brand trio sparkles (not the severity amber/green).
              const fill = [a, pal.pink, pal.blue][i % 3];
              return (
                <path
                  key={deg}
                  className="cc-spark"
                  style={{ animationDelay: `${i * 60}ms` }}
                  d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4} Z`}
                  fill={fill}
                />
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}
