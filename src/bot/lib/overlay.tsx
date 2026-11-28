/**
 * Panel-level overlay root (sheets, confirms) so overlays cover the whole
 * panel rather than the scrolled content. Works inside Shadow DOM because
 * the portal target lives in the same tree.
 */
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const OverlayContext = createContext<HTMLElement | null>(null);

export function PanelOverlay({ children }: { children: ReactNode }) {
  const el = useContext(OverlayContext);
  return el ? createPortal(children, el) : children;
}
