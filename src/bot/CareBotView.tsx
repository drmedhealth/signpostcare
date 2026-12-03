/**
 * Theming root + layout (floating launcher/panel or inline). Takes the
 * resolved packs explicitly so tests and the Studio can inject their own;
 * `<CareBot/>` wires it to the bundled registry.
 */
import { AnimatePresence, LazyMotion, m, MotionConfig, domAnimation } from "framer-motion";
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
import { Launcher } from "./components/Launcher";
import { cx } from "./components/ui";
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
    handoff: {
      telehealthUrl: config.telehealthUrl,
      contactUrl: config.contactUrl,
      urgentCareUrl: config.urgentCareUrl,
    },
    relayUrl: config.relayUrl,
    locale: config.locale ?? "en",
    brandColor: brand,
    reduced,
    quality,
    threeDOn,
    theme,
    titleId,
    quickStarts: config.quickStarts,
    faqs: config.faqs,
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={reduced ? "always" : "never"}>
        <div
          data-signpostcare=""
          className={cx(
            // overflow-anchor: none keeps the browser from picking a node in the
            // bot as the PAGE's scroll anchor; otherwise a bubble resizing in
            // the thread makes the browser scroll the host page to compensate.
            "text-fg font-sans antialiased [overflow-anchor:none]",
            dark ? "dark" : "light",
            inline && "h-full",
            className,
          )}
          style={style}
        >
          {inline ? (
            <section
              aria-labelledby={titleId}
              // Size containment: the section never grows with its content, so the
              // thread (not the host page) scrolls and the page around an inline
              // embed never reflows (which made browsers' scroll anchoring yank
              // the page as answers were added). It fills a parent with a set
              // height; with no parent height it is a chat-sized 560-640px.
              className={cx(
                PANEL,
                "flex h-full max-h-[max(560px,min(100dvh,820px))] min-h-[clamp(560px,calc(100dvh-2rem),640px)] flex-col rounded-[20px] contain-size",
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
      last.focus({ preventScroll: true });
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus({ preventScroll: true });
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
              // PANEL minus its border, which only the card (not the phone sheet) has.
              "bg-bg border-fg overflow-hidden",
              "fixed z-[2147483000] flex flex-col outline-none",
              // Phones (<= 480px): a full-screen sheet that clears the notch
              // and home indicator. Explicit sides (no inset-auto): inside the
              // zero-size fixed host, an auto top would fall back to the
              // host's static position.
              "top-0 right-0 bottom-0 left-0 rounded-none",
              "pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]",
              // Larger screens: a chat-sized card anchored above the launcher
              // (launcher: 20px from the bottom, 60px tall, then a 12px gap).
              // The % cap fits it inside a transformed containing block too
              // (the Studio's mock page).
              "min-[481px]:top-auto min-[481px]:bottom-[5.75rem] min-[481px]:h-[min(640px,calc(100dvh-6.75rem))] min-[481px]:max-h-[calc(100%-6.75rem)] min-[481px]:w-[min(380px,calc(100vw-2.5rem))]",
              "min-[481px]:rounded-[20px] min-[481px]:border-2 min-[481px]:p-0",
              "min-[481px]:shadow-[5px_5px_0_var(--pink),0_24px_48px_-16px_rgb(10_10_10/0.4)]",
              left
                ? "min-[481px]:right-auto min-[481px]:left-5"
                : "min-[481px]:right-5 min-[481px]:left-auto",
            )}
          >
            <BotPanel {...panelProps} onClose={close} />
          </m.div>
        )}
      </AnimatePresence>

      <Launcher
        ref={launcher}
        open={open}
        reduced={reduced}
        left={left}
        onToggle={() => (open ? close() : setOpen(true))}
      />
    </>
  );
}
