"use client";

import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ------------------------------------------------------------------ */
/* Reduced motion                                                      */
/* ------------------------------------------------------------------ */

const RM_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeRM(cb: () => void) {
  const mq = window.matchMedia?.(RM_QUERY);
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
}

/** `prefers-reduced-motion`, SSR-safe (false on the server). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia?.(RM_QUERY).matches ?? false,
    () => false,
  );
}

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

function isDarkFrom(el: Element | null): boolean {
  // The nearest explicit theme wins (a `.light` panel inside a dark page stays light).
  const scoped = el?.closest(".dark, .light, [data-theme='dark'], [data-theme='light']");
  if (scoped && scoped !== document.documentElement) {
    return scoped.classList.contains("dark") || scoped.getAttribute("data-theme") === "dark";
  }
  return document.documentElement.classList.contains("dark");
}

function subscribeTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  return () => mo.disconnect();
}

/**
 * Dark/light for a scene. Follows the `dark` class next-themes puts on <html>
 * (via a MutationObserver), and also a `.dark`/`.light` ancestor of `ref`, which
 * is how the Shadow-DOM widget scopes its theme away from the host page.
 * Dark on the server: the brand is dark-first.
 */
export function useIsDark(ref: RefObject<Element | null>, forced?: "dark" | "light"): boolean {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => isDarkFrom(ref.current),
    () => true,
  );
  return forced ? forced === "dark" : dark;
}

/* ------------------------------------------------------------------ */
/* Visibility                                                          */
/* ------------------------------------------------------------------ */

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

/**
 * True while the element is (nearly) on screen and the tab is visible.
 * Canvases use it to switch their frameloop to "never" when nobody can see them.
 */
export function useActiveRender(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(true);
  const tabVisible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState !== "hidden",
    () => true,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "80px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  return inView && tabVisible;
}

/* ------------------------------------------------------------------ */
/* Pointer                                                             */
/* ------------------------------------------------------------------ */

export interface PointerState {
  /** -1..1 relative to the element centre, softly saturating far away. */
  x: number;
  y: number;
}

/**
 * Window-level pointer position relative to an element. R3F's own pointer only
 * updates while the cursor is over the canvas; the companion should glance at
 * the cursor anywhere on the panel. Read-only listener: nothing is dispatched.
 */
export function useRelativePointer(
  ref: RefObject<Element | null>,
  reach = 2.5,
): RefObject<PointerState> {
  const state = useRef<PointerState>({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const half = Math.max(r.width, r.height) * 0.5 * reach || 1;
      const dx = (e.clientX - (r.left + r.width / 2)) / half;
      const dy = (e.clientY - (r.top + r.height / 2)) / half;
      // tanh keeps far-away cursors from pinning the eyes to the edge.
      state.current.x = Math.tanh(dx * 1.4);
      state.current.y = -Math.tanh(dy * 1.4);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [ref, reach]);
  return state;
}
