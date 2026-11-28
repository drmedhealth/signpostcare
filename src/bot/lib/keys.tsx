/**
 * Keyboard shortcuts scoped to one bot instance. Handlers register on a
 * stack; the most recently mounted layer (menu, drawer, confirm) gets the
 * key first. Shortcuts listen on the bot root, never on window, so the
 * host page's own keys keep working.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
} from "react";

/**
 * Return true when the key was handled (preventDefault + stops lower
 * layers), "block" to only stop lower layers (modal layers use it so keys
 * keep their native meaning but never reach the screen underneath).
 */
export type KeyHandler = (e: KeyboardEvent<HTMLElement>) => boolean | "block";

export interface KeyScope {
  register: (h: KeyHandler) => () => void;
}

const Ctx = createContext<KeyScope | null>(null);

export function useKeyScope(): {
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  scope: KeyScope;
} {
  const stack = useRef<KeyHandler[]>([]);
  const scope = useMemo<KeyScope>(
    () => ({
      register: (h) => {
        stack.current = [...stack.current, h];
        return () => {
          stack.current = stack.current.filter((x) => x !== h);
        };
      },
    }),
    [],
  );
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    const layers = stack.current;
    for (let i = layers.length - 1; i >= 0; i--) {
      const res = layers[i]?.(e);
      if (res === "block") return;
      if (res) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }
  }, []);
  return { onKeyDown, scope };
}

export const KeyScopeProvider = Ctx.Provider;

export function useKeyHandler(handler: KeyHandler, enabled = true) {
  const scope = useContext(Ctx);
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (!scope || !enabled) return;
    return scope.register((e) => ref.current(e));
  }, [scope, enabled]);
}

/** Targets where Enter/Space/digits already mean something natively. */
export function isNativeControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "BUTTON" || tag === "A" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") return (target as HTMLInputElement).type !== "range";
  return target.getAttribute("role") === "radio" || target.getAttribute("role") === "checkbox";
}

/** Digit 1-9 pressed without modifiers → 0-based index, else null. */
export function digitIndex(e: KeyboardEvent<HTMLElement>): number | null {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  if (!/^[1-9]$/.test(e.key)) return null;
  return Number(e.key) - 1;
}
