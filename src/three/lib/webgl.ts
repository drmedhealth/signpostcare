/**
 * WebGL2 capability probe. three.js r163+ only renders through WebGL2, so a
 * browser without it must get the 2D fallback. The probe context is released
 * immediately so it does not count against the browser's context limit.
 */
let cached: boolean | undefined;

export function supportsWebGL2(): boolean {
  if (cached !== undefined) return cached;
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    cached = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
