"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

/** Copies text to the clipboard with a toast; falls back gracefully when blocked. */
export async function copyText(text: string, what = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(what);
    return true;
  } catch {
    toast.error("Copy failed. Select the text and copy it manually.");
    return false;
  }
}

export function CopyButton({
  text,
  label = "Copy",
  toastText,
  className,
}: {
  text: string;
  label?: string;
  toastText?: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text, toastText)) {
          setDone(true);
          window.setTimeout(() => setDone(false), 1600);
        }
      }}
      className={cn(
        "border-accent bg-accent text-accent-fg hover:shadow-card inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-xs font-bold transition-[box-shadow,transform] hover:-translate-x-px hover:-translate-y-px",
        className,
      )}
    >
      <Icon name={done ? "Check" : "Copy"} size={14} />
      <span>{done ? "Copied" : label}</span>
    </button>
  );
}

const TOKEN = /(<\/?[a-zA-Z][\w-]*|\/?>|[\w-:]+(?==)|"[^"]*"|<!--[\s\S]*?-->)/g;

/** Tiny HTML highlighter that returns React nodes (never innerHTML). */
function highlightHtml(code: string): ReactNode[] {
  return code.split(TOKEN).map((part, i) => {
    if (!part) return null;
    let cls: string | null = null;
    if (part.startsWith("<!--")) cls = "text-muted italic";
    else if (part.startsWith("<") || part === ">" || part === "/>") cls = "text-[#ff8f6b]";
    else if (part.startsWith('"')) cls = "text-[#9be59b]";
    else if (/^[\w-:]+$/.test(part) && code.includes(`${part}=`)) cls = "text-accent-2";
    return cls ? (
      <span key={i} className={cls}>
        {part}
      </span>
    ) : (
      part
    );
  });
}

/**
 * Code window: always ink (a `dark` token island in both themes, like
 * InstantKnowledgeBot's code panels), with a title bar, optional HTML
 * highlighting and a copy button.
 */
export function CodeBlock({
  code,
  title,
  language = "html",
  className,
  copyLabel = "Copy",
  shadow = true,
}: {
  code: string;
  title?: string;
  language?: "html" | "json" | "text" | "bash" | "toml";
  className?: string;
  copyLabel?: string;
  /** Big offset shadow, yellow unless a .cc-pop-* ancestor says otherwise (off when stacked inside another card). */
  shadow?: boolean;
}) {
  return (
    <figure
      className={cn(
        "dark border-line bg-bg text-fg overflow-hidden rounded-2xl border-2",
        shadow && "shadow-[6px_6px_0_var(--cc-pop,var(--accent))]",
        className,
      )}
    >
      <figcaption className="border-line flex items-center gap-3 border-b px-4 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <span className="bg-surface-2 h-2.5 w-2.5 rounded-full" />
          <span className="bg-surface-2 h-2.5 w-2.5 rounded-full" />
          <span className="bg-surface-2 h-2.5 w-2.5 rounded-full" />
        </span>
        <span className="text-muted min-w-0 flex-1 truncate font-mono text-xs">
          {title ?? language}
        </span>
        <CopyButton text={code} label={copyLabel} />
      </figcaption>
      <pre className="text-fg overflow-x-auto p-4 font-mono text-[13px] leading-relaxed sm:p-5">
        <code>{language === "html" ? highlightHtml(code) : code}</code>
      </pre>
    </figure>
  );
}
