/**
 * Browser environment hooks that are safe during SSR and in jsdom
 * (where matchMedia may be missing).
 */
import { useSyncExternalStore } from "react";

function mql(query: string): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  return window.matchMedia(query);
}

export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = mql(query);
      if (!m) return () => {};
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => mql(query)?.matches ?? serverValue,
    () => serverValue,
  );
}

export const usePrefersReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

/**
 * "auto" theme: follow an explicit `dark`/`light` class on <html> (what
 * next-themes and many sites set), otherwise the OS preference.
 */
function htmlThemeClass(): "dark" | "light" | null {
  if (typeof document === "undefined") return null;
  const cl = document.documentElement.classList;
  if (cl.contains("dark")) return "dark";
  if (cl.contains("light")) return "light";
  return null;
}

export function useAutoDark(): boolean {
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  const htmlClass = useSyncExternalStore(
    (cb) => {
      if (typeof MutationObserver === "undefined" || typeof document === "undefined") {
        return () => {};
      }
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => mo.disconnect();
    },
    htmlThemeClass,
    () => null,
  );
  return htmlClass ? htmlClass === "dark" : osDark;
}
