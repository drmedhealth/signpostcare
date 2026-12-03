/**
 * Messaging-app building blocks for the bot thread: bot bubbles (left,
 * surface-2), the person's answers (right, blue with ink text, the same blue
 * as a selected option), a typing indicator and a
 * gentle entrance. Everything here is presentational; the thread itself is
 * derived from in-memory session state (nothing is kept anywhere else).
 */
import { m } from "framer-motion";
import { Pencil } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import { cx, FOCUS } from "./ui";

/** Fades a new message in from slightly below; instant with reduced motion. */
export function MessageIn({
  children,
  reduced,
  className,
}: {
  children: ReactNode;
  reduced: boolean;
  className?: string;
}) {
  return (
    <m.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export const BotBubble = forwardRef<
  HTMLDivElement,
  { children: ReactNode; className?: string; wide?: boolean }
>(function BotBubble({ children, className, wide }, ref) {
  return (
    <div ref={ref} className="flex justify-start">
      <div
        className={cx(
          "bg-surface-2 text-fg rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[0.9rem] leading-relaxed",
          wide ? "w-full" : "max-w-[90%]",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
});

/** The person's answer. "You answered:" is spoken, not shown. */
export function UserBubble({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-end gap-0.5">
      <p className="bg-blue max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-[0.9rem] leading-snug font-medium text-[#0a0a0a]">
        <span className="sr-only">You answered: </span>
        {children}
      </p>
      {action}
    </div>
  );
}

/** "Change answer" under the latest answer. Goes through the engine's back(). */
export function ChangeAnswer({ onClick, answer }: { onClick: () => void; answer: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Change answer: ${answer}`}
      aria-keyshortcuts="Alt+ArrowLeft"
      className={cx(
        "text-muted hover:text-fg hover:bg-surface-2 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium underline-offset-4 hover:underline",
        FOCUS,
      )}
    >
      <Pencil aria-hidden="true" className="size-3.5" />
      Change answer
    </button>
  );
}

/** Decorative: the polite live region announces the message itself. */
export function Typing() {
  return (
    <div className="flex justify-start" aria-hidden="true">
      <div className="bg-surface-2 inline-flex gap-1 rounded-2xl rounded-bl-md px-3.5 py-3">
        {[0, 150, 300].map((d) => (
          <i
            key={d}
            className="bg-muted size-1.5 animate-bounce rounded-full motion-reduce:animate-none"
            style={{ animationDelay: `${d}ms`, animationDuration: "1s" }}
          />
        ))}
      </div>
    </div>
  );
}

/** A quiet centred note in the thread, e.g. "Now: the Skin check". */
export function ThreadNote({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted flex items-center gap-3 py-1 text-xs font-medium">
      <span aria-hidden="true" className="bg-line h-px flex-1" />
      {children}
      <span aria-hidden="true" className="bg-line h-px flex-1" />
    </p>
  );
}
