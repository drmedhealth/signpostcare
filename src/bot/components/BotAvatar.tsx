/**
 * The companion in the bot. With `allow3D` it uses LazyCompanionAvatar,
 * which shows the 2D companion immediately and only fetches the three.js
 * chunk when quality resolves above "off" (WebGL2 present, not forced off).
 * Without it (launcher, 3D toggled off) only the light 2D SVG is rendered,
 * so three.js is never downloaded.
 */
import AvatarFallback from "@/three/avatar/AvatarFallback";
import { AvatarFrame } from "@/three/avatar/AvatarFrame";
import { LazyCompanionAvatar } from "@/three/avatar/LazyCompanionAvatar";
import type { AvatarMood, QualityLevel } from "@/three/avatar/types";

export interface BotAvatarProps {
  mood: AvatarMood;
  accent?: string;
  progress?: number;
  quality: QualityLevel | "auto";
  reducedMotion: boolean;
  size: "panel" | "launcher" | "hero";
  allow3D: boolean;
  className?: string;
}

export function BotAvatar({
  mood,
  accent,
  progress,
  quality,
  reducedMotion,
  size,
  allow3D,
  className,
}: BotAvatarProps) {
  if (!allow3D || quality === "off") {
    return (
      <AvatarFrame size={size} className={className}>
        <AvatarFallback
          mood={mood}
          accent={accent}
          progress={progress}
          reducedMotion={reducedMotion}
        />
      </AvatarFrame>
    );
  }
  return (
    <LazyCompanionAvatar
      mood={mood}
      accent={accent}
      progress={progress}
      quality={quality === "auto" ? undefined : quality}
      reducedMotion={reducedMotion}
      size={size}
      className={className}
    />
  );
}
