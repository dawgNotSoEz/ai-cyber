import { Component, type ErrorInfo, type ReactNode } from "react";

type State = { hasError: boolean };

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("SentinelX UI error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-void p-6 text-white">
          <section className="glass max-w-md rounded-lg p-6 text-center">
            <h1 className="text-xl font-semibold">Console interrupted</h1>
            <p className="mt-3 text-sm text-slate-300">Refresh the page to restore the SentinelX workspace.</p>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
