"use client";

import { useEffect, useState } from "react";
import { SPECIALTIES } from "@/core/specialties";
import HeroScene from "@/three/hero/HeroScene";
import type { QualityLevel } from "@/three/avatar/types";

const LIST = Object.values(SPECIALTIES);

/** Dev showcase for the landing hero: hover a chip to route to that specialty. */
export default function HeroLab() {
  const [highlight, setHighlight] = useState<string | null>(null);
  const [quality, setQuality] = useState<QualityLevel>("high");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [rm, setRm] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <main className="bg-bg text-fg min-h-dvh">
      <div className="relative h-[72vh] min-h-[460px] overflow-hidden">
        <HeroScene
          specialties={LIST}
          highlight={highlight}
          quality={quality}
          reducedMotion={rm}
          className="absolute inset-0"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-6 text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Know where to go, and how soon.
          </h1>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 px-6 py-6">
        {(["high", "low", "off"] as const).map((q) => (
          <button
            key={q}
            type="button"
            aria-pressed={quality === q}
            onClick={() => setQuality(q)}
            className={`rounded-full border px-3 py-1 text-sm ${quality === q ? "border-accent bg-accent-soft" : "border-line text-muted"}`}
          >
            {q}
          </button>
        ))}
        {(["dark", "light"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={theme === t}
            onClick={() => setTheme(t)}
            className={`rounded-full border px-3 py-1 text-sm ${theme === t ? "border-accent bg-accent-soft" : "border-line text-muted"}`}
          >
            {t}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={rm}
          onClick={() => setRm((v) => !v)}
          className={`rounded-full border px-3 py-1 text-sm ${rm ? "border-accent bg-accent-soft" : "border-line text-muted"}`}
        >
          reduced motion
        </button>
      </div>
      <ul className="grid grid-cols-2 gap-3 px-6 pb-12 sm:grid-cols-4 lg:grid-cols-5">
        {LIST.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onMouseEnter={() => setHighlight(s.id)}
              onMouseLeave={() => setHighlight(null)}
              onFocus={() => setHighlight(s.id)}
              onBlur={() => setHighlight(null)}
              className="border-line bg-surface flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm"
            >
              <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
              {s.name}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
