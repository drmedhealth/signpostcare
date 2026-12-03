/** Header menu: text size, 3D on/off, theme. (Start over is its own header button.) */
import { AnimatePresence, m } from "framer-motion";
import {
  Box,
  Check,
  EllipsisVertical,
  MessageCircleQuestion,
  Monitor,
  Moon,
  Sun,
  Type,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ThemePref } from "../lib/prefs";
import { useKeyHandler } from "../lib/keys";
import { HEADER_BTN } from "./header";
import { cx, FOCUS } from "./ui";

interface MenuProps {
  largeText: boolean;
  onToggleLargeText: () => void;
  threeD: boolean;
  onToggle3D: () => void;
  theme: ThemePref;
  onTheme: (t: ThemePref) => void;
  reduced: boolean;
  /** Opens the clinic-questions thread; omitted when there are none (or in an emergency). */
  onClinicQuestions?: () => void;
}

export function Menu(props: MenuProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus({ preventScroll: true });
    const root = (list.current?.getRootNode() ?? document) as Document | ShadowRoot;
    const onDown = (e: Event) => {
      const path = e.composedPath();
      if (
        list.current &&
        !path.includes(list.current) &&
        trigger.current &&
        !path.includes(trigger.current)
      ) {
        setOpen(false);
      }
    };
    root.addEventListener("pointerdown", onDown);
    return () => root.removeEventListener("pointerdown", onDown);
  }, [open]);

  useKeyHandler((e) => {
    if (e.key === "Escape") {
      close();
      return true;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return false;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      const items = [...(list.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
      const root = list.current?.getRootNode() as Document | ShadowRoot | undefined;
      const idx = items.findIndex((i) => i === root?.activeElement);
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? items.length - 1
            : (idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus({ preventScroll: true });
      return true;
    }
    return "block";
  }, open);

  const act =
    (fn: () => void, keepOpen = false) =>
    () => {
      fn();
      if (!keepOpen) close();
    };

  return (
    <div className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label="Options"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className={HEADER_BTN}
      >
        <EllipsisVertical aria-hidden="true" className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            ref={list}
            id={id}
            role="menu"
            aria-label="Options"
            initial={props.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={props.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: props.reduced ? 0 : 0.14 }}
            style={{ transformOrigin: "top right" }}
            className="border-fg bg-surface text-fg shadow-card absolute top-12 right-0 z-40 flex w-60 flex-col rounded-2xl border-[1.5px] p-1.5"
          >
            {props.onClinicQuestions && (
              <>
                <Item
                  icon={<MessageCircleQuestion className="size-4" />}
                  onClick={act(props.onClinicQuestions)}
                >
                  Clinic questions
                </Item>
                <div role="separator" className="bg-line my-1 h-px" />
              </>
            )}
            <Item
              role="menuitemcheckbox"
              checked={props.largeText}
              icon={<Type className="size-4" />}
              onClick={act(props.onToggleLargeText, true)}
            >
              Larger text
            </Item>
            <Item
              role="menuitemcheckbox"
              checked={props.threeD}
              icon={<Box className="size-4" />}
              onClick={act(props.onToggle3D, true)}
            >
              3D companion
            </Item>
            <div role="separator" className="bg-line my-1 h-px" />
            <p className="text-muted px-3 pt-1 pb-0.5 text-xs font-semibold" aria-hidden="true">
              Theme
            </p>
            {(
              [
                ["auto", "Match device", <Monitor key="a" className="size-4" />],
                ["light", "Light", <Sun key="l" className="size-4" />],
                ["dark", "Dark", <Moon key="d" className="size-4" />],
              ] as const
            ).map(([t, label, icon]) => (
              <Item
                key={t}
                role="menuitemradio"
                checked={props.theme === t}
                icon={icon}
                onClick={act(() => props.onTheme(t), true)}
              >
                {label}
              </Item>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Item({
  children,
  icon,
  onClick,
  role = "menuitem",
  checked,
  disabled,
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  role?: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  checked?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "menuitem" ? undefined : !!checked}
      tabIndex={-1}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "text-fg hover:bg-surface-2 focus-visible:bg-surface-2 flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-45",
        FOCUS,
      )}
    >
      <span aria-hidden="true" className="text-muted">
        {icon}
      </span>
      <span className="flex-1">{children}</span>
      {checked && <Check aria-hidden="true" className="text-fg size-4" strokeWidth={3} />}
    </button>
  );
}
