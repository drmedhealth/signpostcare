"use client";

import { lazy, Suspense } from "react";
import { usePrefersReducedMotion } from "../lib/hooks";
import { useQuality } from "../useQuality";
import AvatarFallback from "./AvatarFallback";
import { AvatarFrame } from "./AvatarFrame";
import type { CompanionAvatarProps } from "./types";

// three.js, R3F and postprocessing live in this chunk only.
const CompanionAvatar = lazy(() => import("./CompanionAvatar"));

/**
 * Code-split companion: shows the 2D avatar immediately and swaps in the 3D
 * one when its chunk arrives. With quality "off" the 3D chunk is never fetched.
 */
export function LazyCompanionAvatar(props: CompanionAvatarProps) {
  const effective = useQuality(props.quality ?? "auto");
  const prefersReduced = usePrefersReducedMotion();
  const placeholder = (
    <AvatarFrame size={props.size} className={props.className} label={props.label}>
      <AvatarFallback
        mood={props.mood}
        accent={props.accent}
        progress={props.progress}
        reducedMotion={props.reducedMotion ?? prefersReduced}
      />
    </AvatarFrame>
  );
  if (effective === "off") return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <CompanionAvatar {...props} />
    </Suspense>
  );
}

export default LazyCompanionAvatar;
