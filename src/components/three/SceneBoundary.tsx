import React from "react";

type Props = { children: React.ReactNode; fallback?: React.ReactNode; className?: string };
type State = { failed: boolean };

/** Keeps the page alive if WebGL / a 3D effect fails on an unsupported device. */
export class SceneBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(err: unknown) {
    console.warn("[SPOTIPULSE] 3D scene disabled:", err);
  }

  render() {
    if (this.state.failed) {
      return (
        <div
          className={this.props.className}
          style={{
            background:
              "radial-gradient(circle at 30% 25%, rgba(30,215,96,.25), transparent 55%), radial-gradient(circle at 70% 70%, rgba(240,51,140,.22), transparent 55%), #05060c",
          }}
        >
          {this.props.fallback ?? (
            <div className="flex h-full items-center justify-center text-center text-[11px] text-slate-500">
              3D mode needs WebGL —
              <br />
              every chart below still works.
            </div>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
