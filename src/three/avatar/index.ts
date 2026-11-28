/**
 * Public entry for the companion. Import from here in app/widget code so
 * three.js stays out of the main chunk (LazyCompanionAvatar loads it on demand).
 */
export type { AvatarMood, CompanionAvatarProps, QualityLevel } from "./types";
export { LazyCompanionAvatar } from "./LazyCompanionAvatar";
export { default as AvatarFallback } from "./AvatarFallback";
export type { AvatarFallbackProps } from "./AvatarFallback";
export { AVATAR_PX } from "./AvatarFrame";
export {
  useQuality,
  setQualityOverride,
  getQualityOverride,
  QUALITY_STORAGE_KEY,
} from "../useQuality";
