"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import { Vector2 } from "three";
import { useActiveRender, useIsDark, useRelativePointer } from "../lib/hooks";
import { PALETTE } from "../palette";
import { Companion } from "./Companion";
import type { RigPalette } from "./CompanionRig";
import type { AvatarMood } from "./types";

export interface AvatarCanvasProps {
  mood: AvatarMood;
  accent?: string;
  progress: number;
  reducedMotion: boolean;
  quality: "high" | "low";
  size: "hero" | "panel" | "launcher";
  /** Called when the GL context is lost so the parent can show the 2D fallback. */
  onContextLost: () => void;
}

const FRAMING = {
  hero: { z: 7.4, fov: 32, y: -0.28 },
  panel: { z: 6.6, fov: 30, y: -0.05 },
  launcher: { z: 6.0, fov: 30, y: 0 },
} as const;

const CA_OFFSET = new Vector2(0.0007, 0.0005);

/** Re-render once whenever inputs change on a demand-driven canvas. */
function Invalidator({ deps }: { deps: readonly unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps is the dependency list itself
  }, [invalidate, ...deps]);
  return null;
}

export default function AvatarCanvas({
  mood,
  accent,
  progress,
  reducedMotion,
  quality,
  size,
  onContextLost,
}: AvatarCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const active = useActiveRender(host);
  const isDark = useIsDark(host);
  const look = useRelativePointer(host, size === "hero" ? 1.6 : 3);
  const [degraded, setDegraded] = useState(false);

  // Bloom only adds light, which is invisible (or washes out) on light pages: dark only.
  // Launcher stays on the cheap path regardless of preference: it is always on screen.
  const q = quality === "high" && !degraded && size !== "launcher" ? "high" : "low";
  const theme = isDark ? PALETTE.dark : PALETTE.light;
  const palette = useMemo<RigPalette>(
    () => ({
      accent: accent ?? theme.core,
      accent2: theme.core2,
      alert: theme.alert,
      warm: theme.warm,
      calm: theme.calm,
    }),
    [accent, theme],
  );
  const frame = FRAMING[size];
  // The launcher is ~56 CSS px, so even dpr 2 is only 112 px square: keep it crisp.
  const dpr: [number, number] = q === "high" || size === "launcher" ? [1, 2] : [1, 1];

  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        dpr={dpr}
        flat
        frameloop={!active ? "never" : reducedMotion ? "demand" : "always"}
        camera={{ position: [0, frame.y, frame.z], fov: frame.fov, near: 0.1, far: 40 }}
        gl={{
          alpha: true,
          antialias: q === "low",
          stencil: false,
          powerPreference: size === "hero" ? "high-performance" : "default",
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.domElement.addEventListener("webglcontextlost", onContextLost, { once: true });
        }}
        aria-hidden
        tabIndex={-1}
        style={{ pointerEvents: "none" }}
      >
        {q === "high" ? (
          <PerformanceMonitor onDecline={() => setDegraded(true)} flipflops={1} />
        ) : null}
        <Invalidator deps={[mood, palette, progress, isDark, reducedMotion]} />
        <Companion
          mood={mood}
          palette={palette}
          isDark={isDark}
          progress={progress}
          reducedMotion={reducedMotion}
          quality={q}
          detail={size}
          look={look}
        />
        {/* Bloom only at hero size: on the small panel canvas its haze fills the
            whole (transparent) canvas and reads as an opaque box on the page. */}
        {q === "high" && isDark && size === "hero" ? (
          <EffectComposer multisampling={4}>
            <Bloom
              mipmapBlur
              intensity={1.05}
              luminanceThreshold={0.55}
              luminanceSmoothing={0.3}
              radius={0.72}
            />
            <ChromaticAberration offset={CA_OFFSET} radialModulation modulationOffset={0.35} />
            {/* Bloom leaks faint light to the canvas edge, which reads as a box on the page. */}
            <Vignette offset={0.42} darkness={1} />
          </EffectComposer>
        ) : null}
      </Canvas>
    </div>
  );
}
