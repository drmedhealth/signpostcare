"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PACKS } from "@/core/packs";
import { LEGAL_NAV, PRIMARY_NAV, SUPPORT_NAV } from "@/lib/nav";
import { REVIEW_LABEL } from "@/lib/packs";
import { setQualityPreference } from "@/lib/quality";
import { REPO_URL } from "@/lib/site";

const OPEN_EVENT = "cc-palette-open";

/** Opens the palette from anywhere (header button, other components). */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

interface Action {
  id: string;
  label: string;
  hint?: string;
  icon: IconName | (string & Record<never, never>);
  keywords?: string[];
  run: () => void;
}

const PAGE_ICON: Record<string, IconName> = {
  "/bots": "Compass",
  "/studio": "Building2",
  "/safety": "ShieldCheck",
  "/developers": "Code",
  "/privacy": "Lock",
  "/terms": "BookOpen",
  "/support": "HeartHandshake",
};

const groupClass =
  "[&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:uppercase";

/** Cmd/Ctrl+K palette (cmdk) to jump to any bot or page. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const go = (href: string) => () => router.push(href);

  const groups: Array<{ heading: string; actions: Action[] }> = [
    {
      heading: "Bots",
      actions: PACKS.map((pack) => ({
        id: `pack-${pack.id}`,
        label: pack.title,
        // Only drafts are called out; released and reviewed packs just show their one-liner.
        hint: pack.review.status === "draft" ? REVIEW_LABEL.draft : pack.tagline,
        icon: pack.icon,
        keywords: [pack.id, pack.specialty, pack.tagline],
        run: go(`/bots/${pack.id}`),
      })),
    },
    {
      heading: "Pages",
      actions: [
        { id: "home", label: "Home", icon: "Compass" as const, run: go("/") },
        ...[...PRIMARY_NAV, ...LEGAL_NAV, SUPPORT_NAV].map((item) => ({
          id: item.href,
          label: item.label === "For clinics" ? "For clinics: setup wizard" : item.label,
          icon: PAGE_ICON[item.href] ?? "ArrowRight",
          run: go(item.href),
        })),
        {
          id: "github",
          label: "Star on GitHub",
          icon: "Star",
          run: () => window.open(REPO_URL, "_blank", "noreferrer"),
        },
      ],
    },
    {
      heading: "Preferences",
      actions: [
        { id: "t-light", label: "Light theme", icon: "Sun", run: () => setTheme("light") },
        { id: "t-dark", label: "Dark theme", icon: "Moon", run: () => setTheme("dark") },
        { id: "t-sys", label: "System theme", icon: "Monitor", run: () => setTheme("system") },
        {
          id: "q-off",
          label: "Turn the 3D avatar off (2D only)",
          icon: "EyeOff",
          run: () => setQualityPreference("off"),
        },
        {
          id: "q-auto",
          label: "3D avatar quality: automatic",
          icon: "Gauge",
          run: () => setQualityPreference("auto"),
        },
      ],
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-label="Command palette"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        if (event.target === dialogRef.current) setOpen(false);
      }}
      className="cc-palette bg-surface-solid text-fg border-fg shadow-glow mx-auto mt-[12vh] w-[min(38rem,calc(100%-2rem))] overflow-hidden rounded-2xl border-2 p-0"
    >
      {open ? (
        <Command label="Command palette" loop>
          <div className="border-line flex items-center gap-2 border-b px-4">
            <Icon name="Search" className="text-muted" />
            <Command.Input
              autoFocus
              placeholder="Search bots, pages and settings…"
              className="placeholder:text-muted h-14 w-full bg-transparent text-[15px] outline-none"
            />
            <kbd className="border-line-strong text-muted rounded-md border px-1.5 font-mono text-[11px]">
              Esc
            </kbd>
          </div>
          <Command.List className="max-h-[min(24rem,60vh)] overflow-y-auto p-2">
            <Command.Empty className="text-muted px-3 py-8 text-center text-sm">
              Nothing matches. Try a specialty, like “skin” or “heart”.
            </Command.Empty>
            {groups
              .filter((g) => g.actions.length > 0)
              .map((group) => (
                <Command.Group key={group.heading} heading={group.heading} className={groupClass}>
                  {group.actions.map((action) => (
                    <Command.Item
                      key={action.id}
                      value={`${action.label} ${action.id}`}
                      keywords={action.keywords}
                      onSelect={() => {
                        setOpen(false);
                        action.run();
                      }}
                      className="data-[selected=true]:bg-surface-2 data-[selected=true]:text-fg text-muted flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm"
                    >
                      <span className="bg-surface-2 text-fg grid h-8 w-8 shrink-0 place-items-center rounded-lg">
                        <Icon name={action.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-fg block truncate font-medium">{action.label}</span>
                        {action.hint ? (
                          <span className="text-muted block truncate text-xs">{action.hint}</span>
                        ) : null}
                      </span>
                      <Icon name="ArrowRight" size={14} className="opacity-50" />
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
          </Command.List>
        </Command>
      ) : null}
    </dialog>
  );
}
