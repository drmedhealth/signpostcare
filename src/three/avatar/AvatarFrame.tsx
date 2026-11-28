"use client";

import type { CSSProperties, ReactNode } from "react";
import type { CompanionAvatarProps } from "./types";

/** Default box per size preset, used only when the consumer passes no className. */
export const AVATAR_PX = { hero: 380, panel: 96, launcher: 56 } as const;

/**
 * Shared outer box for the 3D canvas, the lazy placeholder and the 2D
 * fallback, so swapping between them never shifts layout.
 */
export function AvatarFrame({
  size = "panel",
  className,
  label,
  children,
}: Pick<CompanionAvatarProps, "size" | "className" | "label"> & { children: ReactNode }) {
  // The consumer's className owns the outer box (it may be absolute/fixed); we only add size defaults.
  const style: CSSProperties | undefined = className
    ? undefined
    : { width: AVATAR_PX[size], height: AVATAR_PX[size] };
  return (
    <div
      className={className}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-cc-avatar={size}
    >
      <div style={{ position: "relative", width: "100%", height: "100%" }}>{children}</div>
    </div>
  );
}
