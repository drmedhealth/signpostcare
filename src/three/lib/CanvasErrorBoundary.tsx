"use client";

import { Component, type ReactNode } from "react";

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/**
 * Catches WebGL context creation failures, shader compile errors and lost
 * contexts surfaced by R3F, and swaps in the 2D fallback. The 3D layer is
 * decorative, so a failure must never take the bot down with it.
 */
export class CanvasErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
