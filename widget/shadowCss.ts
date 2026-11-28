/**
 * Adapts the compiled Tailwind CSS for a Shadow DOM:
 * - `rem` → `px`: rem resolves against the HOST page's <html> font-size,
 *   which sites often change (62.5% tricks); px keeps the widget stable and
 *   it still scales with browser zoom.
 * - `@property` is ignored inside shadow trees, so Tailwind's registered
 *   defaults (shadows, rings, transforms) would be missing; re-declare them
 *   as plain custom properties in the base layer, so utilities still win.
 */
export function adaptCssForShadow(css: string): string {
  // Skip escaped class selectors such as `.h-\[calc\(100dvh-7\.5rem\)\]`.
  const withPx = css.replace(/(?<![\\\d.])(-?\d*\.?\d+)rem\b(?!\\)/g, (_, n: string) => {
    const px = Math.round(Number(n) * 16 * 1000) / 1000;
    return `${px}px`;
  });
  const defaults: string[] = [];
  for (const m of withPx.matchAll(/@property\s+(--[\w-]+)\s*\{([^}]*)\}/g)) {
    const init = /initial-value:\s*([^;]+);?/.exec(m[2] ?? "");
    if (m[1] && init?.[1]) defaults.push(`${m[1]}:${init[1].trim()}`);
  }
  return defaults.length
    ? `${withPx}\n@layer base{:host,*,::before,::after,::backdrop{${defaults.join(";")}}}`
    : withPx;
}
