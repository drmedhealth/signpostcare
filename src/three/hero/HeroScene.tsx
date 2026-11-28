"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { easing } from "maath";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import type { SpecialtyMeta } from "@/core/specialties";
import { Companion } from "@/three/avatar/Companion";
import type { RigPalette } from "@/three/avatar/CompanionRig";
import AvatarFallback from "@/three/avatar/AvatarFallback";
import type { QualityLevel } from "@/three/avatar/types";
import { CanvasErrorBoundary } from "@/three/lib/CanvasErrorBoundary";
import {
  type PointerState,
  useActiveRender,
  useIsDark,
  usePrefersReducedMotion,
  useRelativePointer,
} from "@/three/lib/hooks";
import { PALETTE } from "@/three/palette";
import { useQuality } from "@/three/useQuality";
import { type HeroPlanetSpec, type HeroQuality, HeroRig } from "./HeroRig";

export interface HeroSceneProps {
  /** Specialties orbiting the companion. */
  specialties: SpecialtyMeta[];
  /** Highlighted specialty id (e.g. on hover of a card below). */
  highlight?: string | null;
  quality?: QualityLevel;
  reducedMotion?: boolean;
  className?: string;
  /**
   * Force a theme. Omitted: follows the `dark` class on <html> (next-themes)
   * or the nearest `.dark` / `.light` ancestor.
   */
  theme?: "dark" | "light";
}

/** 2D fallback orbit tilts (degrees); dots use the same rotation as their ellipse. */
const SHELL_TILT_DEG = [-6, 5, -3, 7];

const CAMERA_BASE = { x: 0, y: 3.4, z: 12.2 } as const;

function HeroContent({
  specs,
  highlight,
  isDark,
  reducedMotion,
  quality,
  pointer,
}: {
  specs: HeroPlanetSpec[];
  highlight: number;
  isDark: boolean;
  reducedMotion: boolean;
  quality: HeroQuality;
  pointer: RefObject<PointerState>;
}) {
  const specKey = specs.map((s) => `${s.id}:${s.color}`).join("|");
  // specKey captures every field the rig reads, so rebuilding on it (not the array identity) is safe.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rig = useMemo(() => new HeroRig(specs, quality), [specKey, quality]);
  useEffect(() => () => rig.dispose(), [rig]);
  const gaze = useMemo<RefObject<PointerState>>(() => ({ current: rig.look }), [rig]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [invalidate, highlight, isDark, reducedMotion]);

  const theme = isDark ? PALETTE.dark : PALETTE.light;
  const palette = useMemo<RigPalette>(
    () => ({
      accent: theme.core,
      accent2: theme.core2,
      alert: theme.alert,
      warm: theme.warm,
      calm: theme.calm,
    }),
    [theme],
  );

  useFrame((state, delta) => {
    const settling = rig.update(delta, {
      highlight,
      isDark,
      reducedMotion,
      accent: theme.core,
      viewportH: state.gl.domElement.height,
    });
    // Gentle mouse parallax: the camera drifts, the companion stays the anchor.
    const cam = state.camera;
    if (!reducedMotion) {
      easing.damp3(
        cam.position,
        [
          CAMERA_BASE.x + pointer.current.x * 1.1,
          CAMERA_BASE.y + pointer.current.y * 0.7,
          CAMERA_BASE.z,
        ],
        0.9,
        delta,
      );
    }
    cam.lookAt(0, 0, 0);
    if (settling && state.frameloop === "demand") state.invalidate();
  });

  return (
    <>
      <primitive object={rig.root} />
      <Companion
        mood={highlight >= 0 ? "listening" : "idle"}
        palette={palette}
        isDark={isDark}
        progress={0}
        reducedMotion={reducedMotion}
        quality={quality}
        detail="hero"
        look={gaze}
      />
    </>
  );
}

/** Static 2D stand-in for quality "off" / no WebGL: the 2D companion over soft orbits. */
function HeroFallback({
  specialties,
  reducedMotion,
}: {
  specialties: SpecialtyMeta[];
  reducedMotion: boolean;
}) {
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
      <svg
        viewBox="-400 -200 800 400"
        preserveAspectRatio="xMidYMid meet"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        focusable="false"
      >
        {[150, 220, 290, 360].map((rx, i) => (
          <ellipse
            key={rx}
            cx="0"
            cy="0"
            rx={rx}
            ry={rx * 0.3}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.14"
            transform={`rotate(${SHELL_TILT_DEG[i] ?? 0})`}
          />
        ))}
        {specialties.map((s, i) => {
          const shell = i % 4;
          const rx = [150, 220, 290, 360][shell] ?? 150;
          const a = (Math.floor(i / 4) / Math.ceil(specialties.length / 4)) * Math.PI * 2 + shell;
          const x = Math.round(Math.cos(a) * rx * 100) / 100;
          const y = Math.round(Math.sin(a) * rx * 0.3 * 100) / 100;
          return (
            <circle
              key={s.id}
              cx={x}
              cy={y}
              r="6"
              fill={s.color}
              opacity="0.9"
              transform={`rotate(${SHELL_TILT_DEG[shell] ?? 0})`}
            />
          );
        })}
      </svg>
      <div style={{ width: "min(34%, 260px)", aspectRatio: "1", position: "relative" }}>
        <AvatarFallback mood="idle" reducedMotion={reducedMotion} />
      </div>
    </div>
  );
}

/**
 * Portal landing hero: Compass at the centre, specialties orbiting as glowing
 * planets, routing pulses arcing out to them, a deep starfield and nebula.
 * Decorative (aria-hidden); the cards below carry the real content.
 */
export default function HeroScene({
  specialties,
  highlight = null,
  quality,
  reducedMotion,
  className,
  theme,
}: HeroSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const effective = useQuality(quality ?? "auto");
  const prefersReduced = usePrefersReducedMotion();
  const rm = reducedMotion ?? prefersReduced;
  const isDark = useIsDark(host, theme);
  const active = useActiveRender(host);
  const pointer = useRelativePointer(host, 1);
  const [degraded, setDegraded] = useState(false);
  const [lost, setLost] = useState(false);

  const specs = useMemo<HeroPlanetSpec[]>(
    () => specialties.map((s) => ({ id: s.id, color: s.color })),
    [specialties],
  );
  const highlightIndex = highlight ? specialties.findIndex((s) => s.id === highlight) : -1;
  const q: HeroQuality = effective === "high" && !degraded ? "high" : "low";

  const fallback = <HeroFallback specialties={specialties} reducedMotion={rm} />;
  return (
    <div className={className} style={className ? undefined : { height: 520 }} aria-hidden>
      {/* Inner box: the consumer's className may itself be absolute/fixed; never override it. */}
      <div ref={host} style={{ position: "relative", width: "100%", height: "100%" }}>
        {effective === "off" || lost ? (
          fallback
        ) : (
          <CanvasErrorBoundary fallback={fallback}>
            <Canvas
              dpr={q === "high" ? [1, 2] : [1, 1]}
              flat
              frameloop={!active ? "never" : rm ? "demand" : "always"}
              camera={{
                position: [CAMERA_BASE.x, CAMERA_BASE.y, CAMERA_BASE.z],
                fov: 35,
                near: 0.1,
                far: 80,
              }}
              gl={{
                alpha: true,
                antialias: q === "low",
                stencil: false,
                powerPreference: "high-performance",
              }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                gl.domElement.addEventListener("webglcontextlost", () => setLost(true), {
                  once: true,
                });
              }}
              tabIndex={-1}
              style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
            >
              {q === "high" ? (
                <PerformanceMonitor onDecline={() => setDegraded(true)} flipflops={1} />
              ) : null}
              <HeroContent
                specs={specs}
                highlight={highlightIndex}
                isDark={isDark}
                reducedMotion={rm}
                quality={q}
                pointer={pointer}
              />
              {q === "high" && isDark ? (
                <EffectComposer multisampling={4}>
                  <Bloom
                    mipmapBlur
                    intensity={0.95}
                    luminanceThreshold={0.6}
                    luminanceSmoothing={0.3}
                    radius={0.75}
                  />
                  <Vignette offset={0.38} darkness={0.85} />
                </EffectComposer>
              ) : null}
            </Canvas>
          </CanvasErrorBoundary>
        )}
      </div>
    </div>
  );
}
