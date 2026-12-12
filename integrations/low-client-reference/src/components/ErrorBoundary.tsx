import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Heading shown above the error text. */
  title?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches a screen that throws while rendering. Without it React unmounts the whole app and the
 * window goes black. With it only that screen shows the error and the sidebar keeps working.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("LOW CLIENT screen error:", error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="h-full overflow-y-auto p-8">
        <div className="max-w-2xl rounded-2xl border border-red-500/30 bg-red-500/10 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-red-200">{this.props.title ?? "Bu ekran açılamadı"}</h2>
          <p className="text-sm text-red-100/80">
            Diğer sekmelerden devam edebilirsin. Sorun sürerse aşağıdaki hata metnini geliştiriciye gönder.
          </p>
          <pre className="text-xs whitespace-pre-wrap break-all rounded-lg bg-black/40 p-3 text-red-200">{error.message}</pre>
          <button
            onClick={() => this.setState({ error: null })}
            className="h-9 px-4 rounded-lg bg-accent text-[#04202a] text-sm font-semibold"
          >
            Tekrar dene
          </button>
        </div>
      </div>
    );
  }
}
