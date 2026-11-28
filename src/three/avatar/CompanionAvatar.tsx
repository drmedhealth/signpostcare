"use client";

import { useState } from "react";
import { CanvasErrorBoundary } from "../lib/CanvasErrorBoundary";
import { usePrefersReducedMotion } from "../lib/hooks";
import { useQuality } from "../useQuality";
import AvatarCanvas from "./AvatarCanvas";
import AvatarFallback from "./AvatarFallback";
import { AvatarFrame } from "./AvatarFrame";
import type { CompanionAvatarProps } from "./types";

/**
 * "Compass", the bot's companion: a glass orb with a living nebula core,
 * expressive light eyes and a compass ring that doubles as the progress halo.
 * Decorative by default (aria-hidden) unless `label` is given.
 *
 * `quality` undefined means "auto" (device heuristic + saved override). Any
 * WebGL failure or context loss falls back to the 2D SVG version.
 */
export default function CompanionAvatar({
  mood,
  accent,
  quality,
  reducedMotion,
  progress = 0,
  size = "panel",
  className,
  label,
}: CompanionAvatarProps) {
  const effective = useQuality(quality ?? "auto");
  const prefersReduced = usePrefersReducedMotion();
  const rm = reducedMotion ?? prefersReduced;
  const [lost, setLost] = useState(false);

  const fallback = (
    <AvatarFallback mood={mood} accent={accent} progress={progress} reducedMotion={rm} />
  );

  return (
    <AvatarFrame size={size} className={className} label={label}>
      {effective === "off" || lost ? (
        fallback
      ) : (
        <CanvasErrorBoundary fallback={fallback}>
          <AvatarCanvas
            mood={mood}
            accent={accent}
            progress={progress}
            reducedMotion={rm}
            quality={effective}
            size={size}
            onContextLost={() => setLost(true)}
          />
        </CanvasErrorBoundary>
      )}
    </AvatarFrame>
  );
}
