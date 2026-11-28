/**
 * <signpost-care> custom element: mounts <CareBot/> inside an open Shadow DOM
 * so host-page CSS can't break the bot and the bot's CSS can't leak out.
 * Attributes map to BotConfig (see attributes.ts) and are live: changing one
 * re-renders. The element never dispatches events to the host page.
 */
import { createRoot, type Root } from "react-dom/client";
import CareBot from "@/bot/CareBot";
import { LIGHT_TOKENS, DARK_TOKENS, tokensToCss } from "@/bot/lib/tokens";
import { PACKS } from "@/core/packs";
import { CONFIG_ATTRIBUTE_NAMES, parseConfig } from "./attributes";
import { adaptCssForShadow } from "./shadowCss";
import css from "./widget.css?inline";

const KNOWN_PACKS: ReadonlySet<string> = new Set(PACKS.map((p) => p.id));

/** Built once per page; shared by every instance. */
let sheetText: string | undefined;
function styles(): string {
  sheetText ??=
    adaptCssForShadow(css) +
    // Fallback tokens for anything rendered outside the bot root.
    `\n:host{${tokensToCss(LIGHT_TOKENS)}}` +
    `\n@media (prefers-color-scheme: dark){:host{${tokensToCss(DARK_TOKENS)}}}`;
  return sheetText;
}

let constructed: CSSStyleSheet | undefined;
function adopt(shadow: ShadowRoot) {
  try {
    if ("adoptedStyleSheets" in shadow && typeof CSSStyleSheet === "function") {
      constructed ??= (() => {
        const s = new CSSStyleSheet();
        s.replaceSync(styles());
        return s;
      })();
      shadow.adoptedStyleSheets = [constructed];
      return;
    }
  } catch {
    // Older engines: fall through to a <style> element.
  }
  const style = document.createElement("style");
  style.textContent = styles();
  shadow.appendChild(style);
}

export class SignpostCareElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [...CONFIG_ATTRIBUTE_NAMES];
  }

  #root: Root | undefined;
  #mount: HTMLDivElement | undefined;

  connectedCallback() {
    if (!this.#mount) {
      const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
      adopt(shadow);
      this.#mount = document.createElement("div");
      this.#mount.style.height = "100%";
      shadow.appendChild(this.#mount);
    }
    this.#root ??= createRoot(this.#mount);
    this.#render();
  }

  attributeChangedCallback() {
    if (this.#root) this.#render();
  }

  disconnectedCallback() {
    // Moving the element in the DOM fires disconnect+connect; only tear
    // down (and so wipe the in-memory session) when it is really gone.
    queueMicrotask(() => {
      if (this.isConnected) return;
      this.#root?.unmount();
      this.#root = undefined;
    });
  }

  #render() {
    const config = parseConfig((n) => this.getAttribute(n), KNOWN_PACKS);
    this.#root?.render(<CareBot config={config} />);
  }
}

export function defineSignpostCare(tag = "signpost-care") {
  // Guard against the script being included twice.
  if (!customElements.get(tag)) customElements.define(tag, SignpostCareElement);
}
