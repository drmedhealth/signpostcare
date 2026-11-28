"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider, useTheme } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CommandPalette } from "./CommandPalette";

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-center"
      toastOptions={{
        className: "!rounded-xl !border-2 !border-fg !font-sans !shadow-glow",
      }}
    />
  );
}

/** Client-side providers and app-wide singletons (theme, motion, palette, toasts). */
export function Providers({ children }: { children: ReactNode }) {
  return (
    // Light (warm paper) is the default, like InstantKnowledgeBot; dark stays one click away.
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        {children}
        <CommandPalette />
        <ThemedToaster />
      </MotionConfig>
    </ThemeProvider>
  );
}
