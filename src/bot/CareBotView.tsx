/**
 * Theming root + layout (floating launcher/panel or inline). Takes the
 * resolved packs explicitly so tests and the Studio can inject their own;
 * `<CareBot/>` wires it to the bundled registry.
 */
import { AnimatePresence, LazyMotion, m, MotionConfig, domAnimation } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Pack } from "@/core/schema";
import type { QualityLevel } from "@/three/avatar/types";
import { BotPanel, type BotPanelProps } from "./BotPanel";
import { cx, FOCUS } from "./components/ui";
import { useAutoDark, usePrefersReducedMotion } from "./lib/env";
import type { ResolvedPacks } from "./lib/packs";
import { usePrefs } from "./lib/prefs";
import { brandOverrides, DARK_TOKENS, isHexColor, LIGHT_TOKENS, tokensToStyle } from "./lib/tokens";
import type { BotConfig } from "./types";

export interface CareBotViewProps {
  config: BotConfig;
  resolved: ResolvedPacks;
  lookupPack: (id: string) => Pack | undefined;
  className?: string;
  /** Force the inline layout (portal pages). */
  forceInline?: boolean;
}

/**
 * Opaque paper panel with an ink border. (A translucent surface turns muddy
 * over arbitrary host pages, so the panel always paints its own background.)
 */
const PANEL = "bg-bg border-fg overflow-hidden border-2";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function CareBotView({
  config,
  resolved,
  lookupPack,
  className,
  forceInline,
}: CareBotViewProps) {
  const reduced = usePrefersReducedMotion();
  const autoDark = useAutoDark();
  const prefs = usePrefs();
  const titleId = useId();

  const theme = prefs.theme ?? config.theme ?? "auto";
  const dark = theme === "dark" || (theme === "auto" && autoDark);
  const brand = isHexColor(config.brandColor) ? config.brandColor : undefined;

  const configQuality = config.quality ?? "auto";
  const threeDOn = prefs.threeD ?? configQuality !== "off";
  // "auto" is resolved by the avatar (WebGL2, device class, reduced motion).
  const quality: QualityLevel | "auto" = !threeDOn
    ? "off"
    : configQuality === "off"
      ? "auto"
      : configQuality;

  const style = useMemo(
    () => ({
      ...tokensToStyle({
        ...(dark ? DARK_TOKENS : LIGHT_TOKENS),
        ...(brand ? brandOverrides(brand) : {}),
      }),
      colorScheme: dark ? "dark" : "light",
    }),
    [dark, brand],
  );

  const inline = forceInline || config.layout === "inline";

  const panelProps: Omit<BotPanelProps, "onClose"> = {
    resolved,
    lookupPack,
    clinicName: config.clinicName,
    clinicPhone: config.clinicPhone,
    bookingUrl: config.bookingUrl,
    relayUrl: config.relayUrl,
    locale: config.locale ?? "en",
    brandColor: brand,
    reduced,
    quality,
    threeDOn,
    theme,
    titleId,
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={reduced ? "always" : "never"}>
        <div
          data-signpostcare=""
          className={cx(
            "text-fg font-sans antialiased",
            dark ? "dark" : "light",
            inline && "h-full",
            className,
          )}
          style={style}
        >
          {inline ? (
            <section
              aria-labelledby={titleId}
              // Capped so the header and composer stay visible and the thread (not
              // the host page) scrolls, even when the parent sets no height.
              className={cx(
                PANEL,
                "flex h-full max-h-[max(560px,min(100dvh,820px))] min-h-[560px] flex-col rounded-[20px]",
              )}
            >
              <BotPanel {...panelProps} />
            </section>
          ) : (
            <Floating
              position={config.position ?? "bottom-right"}
              reduced={reduced}
              titleId={titleId}
              panelProps={panelProps}
            />
          )}
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}

function Floating({
  position,
  reduced,
  titleId,
  panelProps,
}: {
  position: "bottom-right" | "bottom-left";
  reduced: boolean;
  titleId: string;
  panelProps: Omit<BotPanelProps, "onClose">;
}) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const left = position === "bottom-left";

  const close = useCallback(() => {
    setOpen(false);
    // Return focus to the launcher (WCAG 2.4.3) after the panel unmounts.
    window.setTimeout(() => launcher.current?.focus({ preventScroll: true }), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    // Focus the panel body (which owns the shortcuts), not just the dialog shell.
    const body = panel.current?.querySelector<HTMLElement>("[data-cc-panel]");
    (body ?? panel.current)?.focus({ preventScroll: true });
  }, [open]);

  // Focus trap: Tab cycles inside the dialog, including inside Shadow DOM.
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => !el.closest("[inert]") && el.getAttribute("aria-hidden") !== "true",
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = (panel.current.getRootNode() as Document | ShadowRoot).activeElement;
    if (e.shiftKey && (active === first || active === panel.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={trap}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }}
            transition={reduced ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
            style={{ transformOrigin: left ? "bottom left" : "bottom right" }}
            className={cx(
              PANEL,
              "fixed z-[2147483000] flex flex-col outline-none max-sm:border-0",
              // Explicit sides (no inset-auto): inside the zero-size fixed host,
              // an auto top would fall back to the host's static position.
              "top-0 right-0 bottom-0 left-0 rounded-none",
              "sm:top-auto sm:bottom-24 sm:h-[min(660px,calc(100dvh-7.5rem))] sm:w-[400px] sm:rounded-[20px] sm:shadow-[6px_6px_0_var(--pink)]",
              left ? "sm:right-auto sm:left-5" : "sm:right-5 sm:left-auto",
            )}
          >
            <BotPanel {...panelProps} onClose={close} />
          </m.div>
        )}
      </AnimatePresence>

      <m.button
        ref={launcher}
        type="button"
        aria-label={open ? "Close care guide" : "Open care guide: find the right care"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (open) close();
          else {
            setSeen(true);
            setOpen(true);
          }
        }}
        initial={reduced ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={reduced ? undefined : { scale: 1.06 }}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        transition={
          reduced ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 22, delay: 0.3 }
        }
        className={cx(
          "bg-accent text-accent-fg border-fg fixed bottom-5 z-[2147483001] grid size-15 cursor-pointer place-items-center rounded-full border-2 shadow-[4px_4px_0_var(--pink)]",
          left ? "left-5" : "right-5",
          open && "max-sm:hidden",
          FOCUS,
        )}
      >
        {!seen && !reduced && (
          <m.span
            aria-hidden="true"
            className="border-fg absolute -inset-0.5 rounded-full border-2"
            animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 1.2, ease: "easeOut" }}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <m.span
              key="x"
              initial={reduced ? false : { rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={reduced ? undefined : { rotate: 90, opacity: 0 }}
              className="grid place-items-center"
            >
              <X aria-hidden="true" className="size-7" strokeWidth={2.4} />
            </m.span>
          ) : (
            <m.span
              key="chat"
              initial={reduced ? false : { rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={reduced ? undefined : { rotate: -90, opacity: 0 }}
              className="grid place-items-center"
            >
              <MessageCircle aria-hidden="true" className="size-7" strokeWidth={2.2} />
            </m.span>
          )}
        </AnimatePresence>
      </m.button>
    </>
  );
}
