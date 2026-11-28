/**
 * Pack picker as a bot message: "What can I help with?", the router
 * ("Not sure? Start here") and one chip per specialty, like starter chips.
 */
import { ArrowRight, Compass } from "lucide-react";
import type { Pack } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { BotBubble, MessageIn } from "../components/chat";
import { Icon } from "../components/Icon";
import { cx, FOCUS, POP } from "../components/ui";
import { digitIndex, useKeyHandler } from "../lib/keys";
import { reviewWording } from "../lib/review";

interface PackPickerProps {
  router?: Pack;
  packs: readonly Pack[];
  onPick: (pack: Pack) => void;
  reduced: boolean;
}

export const PICKER_PROMPT = "What can I help with?";

/**
 * Topic chip icon discs cycle the brand trio. The accent disc uses accent-fg so
 * it stays legible under a clinic brand colour; blue and pink always carry ink.
 */
const CHIP_TINTS = [
  "bg-accent text-accent-fg",
  "bg-blue text-[#0a0a0a]",
  "bg-pink text-[#0a0a0a]",
] as const;

export function PackPicker({ router, packs, onPick, reduced }: PackPickerProps) {
  const ordered = router ? [router, ...packs] : [...packs];
  useKeyHandler((e) => {
    const i = digitIndex(e);
    const p = i === null ? undefined : ordered[i];
    if (!p) return false;
    onPick(p);
    return true;
  });

  return (
    <MessageIn reduced={reduced} className="flex flex-col gap-3">
      <BotBubble>
        <h2 className="text-fg text-[1.05rem] leading-snug font-bold">{PICKER_PROMPT}</h2>
        <p className="text-muted mt-0.5 text-sm">
          {router ? "Not sure? I can work it out with you." : "Tap the closest match."}
        </p>
      </BotBubble>

      {router && (
        <button
          type="button"
          onClick={() => onPick(router)}
          className={cx(
            "group bg-accent text-accent-fg flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl p-3.5 text-left",
            POP,
            FOCUS,
          )}
        >
          <span className="bg-accent-fg text-accent grid size-11 shrink-0 place-items-center rounded-xl">
            <Compass aria-hidden="true" className="size-6" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-base font-bold">Not sure? Start here</span>
            <span className="text-sm opacity-85">{router.tagline}</span>
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-5 shrink-0 transition-transform group-hover:translate-x-1"
          />
        </button>
      )}

      {packs.length > 0 && (
        <>
          {router && <p className="text-muted px-1 text-sm font-semibold">Or pick a topic</p>}
          <ul aria-label="Specialties" className="flex flex-wrap gap-2">
            {packs.map((p, i) => {
              const sp = SPECIALTIES[p.specialty];
              // Released packs carry no badge; draft / reviewed say so quietly.
              const words = p.review.status === "released" ? null : reviewWording(p.review.status);
              const badge = words && words.charAt(0).toUpperCase() + words.slice(1);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onPick(p)}
                    title={p.tagline}
                    className={cx(
                      "border-fg/50 bg-surface text-fg hover:border-fg hover:bg-surface-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] py-1.5 pr-4 pl-1.5 text-left text-[0.95rem] font-medium transition-colors",
                      FOCUS,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        "border-fg grid size-8 shrink-0 place-items-center rounded-full border-[1.5px]",
                        CHIP_TINTS[i % CHIP_TINTS.length],
                      )}
                    >
                      <Icon name={p.icon || sp.icon} className="size-4" />
                    </span>
                    <span>{p.title}</span>
                    {badge && (
                      <span className="bg-surface-2 text-muted rounded-full px-2 py-0.5 text-[0.7rem] font-semibold">
                        {badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </MessageIn>
  );
}
