/**
 * 2D body picker for `display: "body-map"` questions. Regions use the ids
 * in src/core/bodyRegions.ts; a region is interactive only when the question
 * has an option with that id. Left and right limbs map to the same option,
 * so only one side is a tab stop (the mirror is a pointer-only twin).
 */
import { m } from "framer-motion";
import { useState, type SVGProps } from "react";
import type { BodyRegion } from "@/core/bodyRegions";
import type { Option } from "@/core/schema";
import { cx, FOCUS } from "./ui";

type View = "front" | "back";

type Shape =
  | { t: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { t: "rect"; x: number; y: number; w: number; h: number; r: number }
  | { t: "path"; d: string };

interface RegionDef {
  id: BodyRegion;
  views: View[];
  shapes: Shape[];
}

const mirror = (s: Shape): Shape => {
  if (s.t === "ellipse") return { ...s, cx: 200 - s.cx };
  if (s.t === "rect") return { ...s, x: 200 - s.x - s.w };
  return s;
};
const both = (s: Shape): Shape[] => [s, mirror(s)];

/** Drawn in a 200×420 box; order = paint order (later on top). */
const REGIONS: RegionDef[] = [
  {
    id: "head",
    views: ["front", "back"],
    shapes: [{ t: "ellipse", cx: 100, cy: 36, rx: 24, ry: 28 }],
  },
  { id: "face", views: ["front"], shapes: [{ t: "ellipse", cx: 100, cy: 45, rx: 15, ry: 16 }] },
  {
    id: "neck",
    views: ["front", "back"],
    shapes: [{ t: "rect", x: 89, y: 62, w: 22, h: 18, r: 7 }],
  },
  { id: "chest", views: ["front"], shapes: [{ t: "rect", x: 72, y: 80, w: 56, h: 58, r: 16 }] },
  { id: "upper-back", views: ["back"], shapes: [{ t: "rect", x: 72, y: 80, w: 56, h: 58, r: 16 }] },
  { id: "abdomen", views: ["front"], shapes: [{ t: "rect", x: 74, y: 140, w: 52, h: 46, r: 12 }] },
  {
    id: "lower-back",
    views: ["back"],
    shapes: [{ t: "rect", x: 74, y: 140, w: 52, h: 46, r: 12 }],
  },
  {
    id: "pelvis-groin",
    views: ["front"],
    shapes: [{ t: "path", d: "M76 188 H124 V204 Q100 228 76 204 Z" }],
  },
  {
    id: "hip",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 72, cy: 202, rx: 9, ry: 15 }),
  },
  {
    id: "shoulder",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 63, cy: 90, rx: 15, ry: 12 }),
  },
  {
    id: "upper-arm",
    views: ["front", "back"],
    shapes: both({ t: "rect", x: 46, y: 100, w: 18, h: 48, r: 9 }),
  },
  {
    id: "elbow",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 54, cy: 157, rx: 9.5, ry: 9 }),
  },
  {
    id: "forearm",
    views: ["front", "back"],
    shapes: both({ t: "rect", x: 43, y: 167, w: 17, h: 46, r: 8 }),
  },
  {
    id: "hand-wrist",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 50, cy: 228, rx: 10, ry: 14 }),
  },
  {
    id: "thigh",
    views: ["front", "back"],
    shapes: both({ t: "rect", x: 77, y: 214, w: 21, h: 72, r: 10 }),
  },
  {
    id: "knee",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 87.5, cy: 298, rx: 11, ry: 11 }),
  },
  {
    id: "lower-leg",
    views: ["front", "back"],
    shapes: both({ t: "rect", x: 79, y: 310, w: 17, h: 70, r: 8 }),
  },
  {
    id: "ankle-foot",
    views: ["front", "back"],
    shapes: both({ t: "ellipse", cx: 87, cy: 393, rx: 12, ry: 10 }),
  },
];

function ShapeEl({
  s,
  ...props
}: { s: Shape } & SVGProps<SVGEllipseElement & SVGRectElement & SVGPathElement>) {
  if (s.t === "ellipse") return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...props} />;
  if (s.t === "rect") return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...props} />;
  return <path d={s.d} {...props} />;
}

interface BodyMapProps {
  options: Option[];
  selected: readonly string[];
  multi: boolean;
  onToggle: (id: string) => void;
  reduced: boolean;
}

export function BodyMap({ options, selected, multi, onToggle, reduced }: BodyMapProps) {
  const byId = new Map(options.map((o) => [o.id, o]));
  const hasBackOnly = REGIONS.some((r) => byId.has(r.id) && !r.views.includes("front"));
  const [view, setView] = useState<View>("front");
  const role = multi ? "checkbox" : "radio";

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Body view"
        className="border-fg/50 bg-surface inline-flex rounded-full border-[1.5px] p-1 text-sm"
      >
        {(["front", "back"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={view === v}
            onClick={() => setView(v)}
            className={cx(
              "relative min-h-11 cursor-pointer rounded-full px-4 font-semibold capitalize",
              view === v ? "text-bg" : "text-muted hover:text-fg",
              FOCUS,
            )}
          >
            {view === v && (
              <m.span
                className="bg-fg absolute inset-0 rounded-full"
                initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={
                  reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 36 }
                }
              />
            )}
            <span className="relative">{v}</span>
          </button>
        ))}
      </div>
      {hasBackOnly && view === "front" && (
        <p className="text-muted text-xs">Some areas are on the back view.</p>
      )}

      <svg
        viewBox="0 0 200 420"
        className="h-[min(42vh,300px)] w-auto touch-manipulation select-none"
        role="group"
        aria-label={`Body, ${view} view. Choose ${multi ? "one or more areas" : "an area"}.`}
      >
        <defs>
          <linearGradient id="cc-body-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--surface-2)" />
            <stop offset="100%" stopColor="var(--surface-solid)" />
          </linearGradient>
        </defs>
        {REGIONS.filter((r) => r.views.includes(view)).map((r) => {
          const opt = byId.get(r.id);
          const on = selected.includes(r.id);
          if (!opt) {
            return (
              <g key={r.id} aria-hidden="true">
                {r.shapes.map((s, i) => (
                  <ShapeEl
                    key={i}
                    s={s}
                    fill="url(#cc-body-fill)"
                    stroke="var(--line-strong)"
                    strokeWidth={1}
                  />
                ))}
              </g>
            );
          }
          return r.shapes.map((s, i) => (
            <m.g
              key={`${r.id}-${i}`}
              role={i === 0 ? role : undefined}
              aria-checked={i === 0 ? on : undefined}
              aria-label={i === 0 ? opt.label : undefined}
              aria-hidden={i === 0 ? undefined : true}
              tabIndex={i === 0 ? 0 : -1}
              onClick={() => onToggle(r.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggle(r.id);
                }
              }}
              className="group cursor-pointer outline-none"
              whileHover={reduced ? undefined : { scale: 1.04 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            >
              <title>{opt.label}</title>
              <ShapeEl
                s={s}
                fill={on ? "var(--blue)" : "var(--accent-soft)"}
                stroke={on ? "var(--fg)" : "color-mix(in srgb, var(--fg) 50%, transparent)"}
                strokeWidth={on ? 2.5 : 1.2}
                className="transition-[fill,stroke] duration-200 group-hover:stroke-[var(--fg)] group-focus-visible:stroke-[var(--ring)] group-focus-visible:[stroke-width:3]"
              />
            </m.g>
          ));
        })}
      </svg>
    </div>
  );
}
