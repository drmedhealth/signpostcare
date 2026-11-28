"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { GitHubIcon, Icon } from "@/components/ui/Icon";
import { PRIMARY_NAV } from "@/lib/nav";
import { REPO_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { openCommandPalette } from "./CommandPalette";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Display and padding are left to each use: two conflicting utilities (e.g. `hidden` and
// `inline-flex`) on one element resolve by stylesheet order, not class order.
const iconButton =
  "border-line-strong bg-surface text-fg hover:border-fg min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-2 text-sm font-semibold transition-colors";

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);

  // Close the mobile menu on navigation (pathname change).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  // Escape closes the mobile menu and returns focus to its button.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="border-line bg-bg/85 sticky top-0 z-40 border-b backdrop-blur-md">
      <a
        href="#main"
        className="bg-accent text-accent-fg sr-only z-50 rounded-full px-4 py-2 text-sm font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="SignpostCare home" className="shrink-0 rounded-lg">
          <Logo />
        </Link>

        <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 lg:flex">
          {PRIMARY_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-3.5 text-[15px] font-semibold transition-colors",
                  active ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Search bots and pages"
            aria-keyshortcuts="Control+K Meta+K"
            className={cn(iconButton, "inline-flex xl:px-3")}
          >
            <Icon name="Search" size={17} strokeWidth={2.2} />
            <kbd className="text-muted hidden font-mono text-[11px] xl:inline">⌘K</kbd>
          </button>
          <ThemeToggle className="max-sm:hidden" />
          <Link
            href="/support"
            aria-current={pathname === "/support" ? "page" : undefined}
            className="text-muted hover:text-fg inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors max-md:hidden"
          >
            <Icon name="HeartHandshake" size={17} /> Support
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Star SignpostCare on GitHub"
            className={cn(iconButton, "inline-flex max-sm:hidden xl:px-3")}
          >
            <Icon name="Star" size={16} strokeWidth={2.2} />
            <span className="hidden xl:inline">Star on GitHub</span>
          </a>
          <Link href="/studio" className={buttonClass("primary", "sm", "max-sm:hidden")}>
            Add to your site <span aria-hidden>→</span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
            className={cn(iconButton, "inline-flex lg:hidden")}
          >
            <Icon name={menuOpen ? "X" : "Menu"} size={20} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id={menuId}
          aria-label="Mobile"
          className="border-fg bg-bg absolute inset-x-0 top-full border-b-2 shadow-[0_8px_0_color-mix(in_srgb,var(--pink)_60%,transparent)] lg:hidden"
        >
          <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 pt-3 sm:px-6">
            {[{ href: "/", label: "Home" }, ...PRIMARY_NAV].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={
                    (item.href === "/" ? pathname === "/" : isActive(pathname, item.href))
                      ? "page"
                      : undefined
                  }
                  className="text-fg hover:bg-surface-2 aria-[current=page]:bg-surface-2 flex min-h-12 items-center rounded-xl px-3 text-base font-semibold"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 sm:px-6">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/support"
                onClick={() => setMenuOpen(false)}
                className={buttonClass("secondary", "sm")}
              >
                <Icon name="HeartHandshake" size={16} /> Support
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className={buttonClass("secondary", "sm")}
              >
                <GitHubIcon size={16} /> Star on GitHub
              </a>
            </div>
            <Link
              href="/studio"
              onClick={() => setMenuOpen(false)}
              className={buttonClass("primary", "md")}
            >
              Add to your website <span aria-hidden>→</span>
            </Link>
            <ThemeToggle showLabel className="w-fit" />
          </div>
        </nav>
      ) : null}
    </header>
  );
}
