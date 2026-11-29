"use client";

import { useEffect, useState } from "react";
import CompanionAvatar from "@/three/avatar/CompanionAvatar";
import AvatarFallback from "@/three/avatar/AvatarFallback";
import { LazyCompanionAvatar } from "@/three/avatar";
import type { AvatarMood, QualityLevel } from "@/three/avatar/types";
import { setQualityOverride, useQuality } from "@/three/useQuality";

const MOODS: AvatarMood[] = [
  "idle",
  "greeting",
  "listening",
  "thinking",
  "speaking",
  "concerned",
  "celebrating",
];
const ACCENTS = ["#5eead4", "#38bdf8", "#f472b6", "#fbbf24", "#c084fc", "#4ade80", "#fb7185"];
const QUALITIES: QualityLevel[] = ["high", "low", "off"];

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted w-24 text-xs font-semibold tracking-wide uppercase">{label}</span>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={`rounded-full border px-3 py-1 text-sm transition ${
            value === o
              ? "border-accent bg-accent-soft text-fg"
              : "border-line text-muted hover:border-line-strong"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** Dev showcase: every mood, quality, size, accent and theme of the companion. */
export default function AvatarLab() {
  const [mood, setMood] = useState<AvatarMood>("greeting");
  const [nonce, setNonce] = useState(0);
  const [quality, setQuality] = useState<QualityLevel>("high");
  const [accent, setAccent] = useState<string>(ACCENTS[0] ?? "#5eead4");
  const [progress, setProgress] = useState(0.35);
  const [rm, setRm] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [grid, setGrid] = useState(false);
  const auto = useQuality("auto");

  // Drive the same <html class="dark"> switch next-themes uses in the portal.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <div>
      <main className="bg-bg text-fg min-h-dvh px-4 py-8 sm:px-8">
        <header className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-2xl font-semibold">Companion avatar lab</h1>
          <p className="text-muted text-sm">auto quality on this device: {auto}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="border-line bg-surface relative flex min-h-[460px] items-center justify-center overflow-hidden rounded-3xl border">
            <CompanionAvatar
              key={`${mood}-${nonce}`}
              mood={mood}
              accent={accent}
              quality={quality}
              reducedMotion={rm}
              progress={progress}
              size="hero"
              className="h-[440px] w-[440px] max-w-full"
              label={`Compass, ${mood}`}
            />
          </section>

          <section className="border-line bg-surface flex flex-col gap-4 rounded-3xl border p-5">
            <Seg
              label="Mood"
              value={mood}
              options={MOODS}
              onChange={(m) => {
                setMood(m);
                if (m === mood) setNonce((n) => n + 1);
              }}
            />
            <Seg label="Quality" value={quality} options={QUALITIES} onChange={setQuality} />
            <Seg
              label="Theme"
              value={theme}
              options={["dark", "light"] as const}
              onChange={setTheme}
            />
            <Seg
              label="Motion"
              value={rm ? "reduced" : "full"}
              options={["full", "reduced"] as const}
              onChange={(v) => setRm(v === "reduced")}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted w-24 text-xs font-semibold tracking-wide uppercase">
                Accent
              </span>
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  aria-pressed={accent === c}
                  onClick={() => setAccent(c)}
                  className={`h-7 w-7 rounded-full border-2 ${accent === c ? "border-fg" : "border-transparent"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <label className="flex items-center gap-3 text-sm">
              <span className="text-muted w-24 text-xs font-semibold tracking-wide uppercase">
                Progress
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="flex-1"
              />
              <span className="w-10 text-right tabular-nums">{Math.round(progress * 100)}%</span>
            </label>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="text-muted w-24 text-xs font-semibold tracking-wide uppercase">
                Override
              </span>
              {(["high", "low", "off"] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  className="border-line text-muted rounded-full border px-3 py-1 text-sm"
                  onClick={() => setQualityOverride(q)}
                >
                  save {q}
                </button>
              ))}
              <button
                type="button"
                className="border-line text-muted rounded-full border px-3 py-1 text-sm"
                onClick={() => setQualityOverride(null)}
              >
                clear
              </button>
            </div>

            <h2 className="mt-4 text-sm font-semibold">Sizes</h2>
            <div className="flex items-end gap-6">
              <div className="flex flex-col items-center gap-2">
                <CompanionAvatar
                  mood={mood}
                  accent={accent}
                  quality={quality}
                  reducedMotion={rm}
                  progress={progress}
                  size="panel"
                />
                <span className="text-muted text-xs">panel 96</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <CompanionAvatar
                  mood={mood}
                  accent={accent}
                  quality={quality}
                  reducedMotion={rm}
                  progress={progress}
                  size="panel"
                  className="h-[72px] w-[72px]"
                />
                <span className="text-muted text-xs">panel 72</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="bg-surface-2 rounded-full p-0 shadow-lg">
                  <LazyCompanionAvatar
                    mood={mood}
                    accent={accent}
                    quality={quality}
                    reducedMotion={rm}
                    size="launcher"
                  />
                </div>
                <span className="text-muted text-xs">launcher (lazy)</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <AvatarFallback
                  mood={mood}
                  accent={accent}
                  progress={progress}
                  reducedMotion={rm}
                  className="h-[96px] w-[96px]"
                />
                <span className="text-muted text-xs">2D fallback</span>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-10">
          <button
            type="button"
            className="border-line rounded-full border px-4 py-2 text-sm"
            onClick={() => setGrid((g) => !g)}
            aria-pressed={grid}
          >
            {grid ? "Hide" : "Show"} all-moods grid (7 extra canvases, low quality)
          </button>
          {grid ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
              {MOODS.map((m) => (
                <figure
                  key={m}
                  className="border-line bg-surface flex flex-col items-center gap-2 rounded-2xl border p-3"
                >
                  <CompanionAvatar
                    mood={m}
                    accent={accent}
                    quality="low"
                    reducedMotion={rm}
                    progress={progress}
                    size="panel"
                    className="h-[120px] w-[120px]"
                  />
                  <figcaption className="text-muted text-xs">{m}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
