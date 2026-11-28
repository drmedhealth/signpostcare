"use client";

import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import type { PointerState } from "../lib/hooks";
import {
  type AvatarDetail,
  CompanionRig,
  type RenderQuality,
  type RigPalette,
} from "./CompanionRig";
import type { AvatarMood } from "./types";

export interface CompanionProps {
  mood: AvatarMood;
  palette: RigPalette;
  isDark: boolean;
  progress: number;
  reducedMotion: boolean;
  quality: RenderQuality;
  detail: AvatarDetail;
  /** Gaze target in -1..1 (usually the pointer). Read every frame, never re-renders. */
  look: RefObject<PointerState>;
  position?: [number, number, number];
  scale?: number;
}

/**
 * R3F binding for CompanionRig. GPU resources are built once per
 * quality/detail and disposed on change or unmount; everything else
 * (mood, colours, progress) flows in per frame.
 */
export function Companion({
  mood,
  palette,
  isDark,
  progress,
  reducedMotion,
  quality,
  detail,
  look,
  position,
  scale,
}: CompanionProps) {
  const rig = useMemo(() => new CompanionRig(quality, detail), [quality, detail]);
  useEffect(() => () => rig.dispose(), [rig]);

  useFrame((state, delta) => {
    const settling = rig.update(delta, {
      mood,
      palette,
      isDark,
      progress,
      reducedMotion,
      look: look.current,
      viewportH: state.gl.domElement.height,
    });
    // Demand-driven canvases (reduced motion) keep drawing only while a cross-fade runs.
    if (settling && state.frameloop === "demand") state.invalidate();
  });

  return <primitive object={rig.root} position={position} scale={scale} />;
}
