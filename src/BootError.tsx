import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null; where: string | null };

const shell: React.CSSProperties = {
  minHeight: "100vh",
  margin: 0,
  padding: "32px 28px",
  boxSizing: "border-box",
  background: "#000",
  color: "#e8ecf4",
  fontFamily:
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
};

const muted: React.CSSProperties = {
  margin: "0 0 16px",
  color: "#8b93a7",
  maxWidth: 560,
};

const preBox: React.CSSProperties = {
  margin: 0,
  padding: 14,
  background: "#0c0e12",
  border: "1px solid #2a3140",
  borderRadius: 6,
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  fontSize: 13,
  maxWidth: 720,
  color: "#e8ecf4",
};

const btn: React.CSSProperties = {
  marginTop: 16,
  marginRight: 8,
  padding: "8px 14px",
  border: "1px solid #2a3140",
  borderRadius: 6,
  background: "#141820",
  color: "#e8ecf4",
  cursor: "pointer",
};

/** Crash surface — full black so a dead desk is unmistakable. */
export class BootErrorBoundary extends Component<Props, State> {
  state: State = { error: null, where: null };

  static getDerivedStateFromError(error: Error): State {
    return { error, where: null };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const where = info.componentStack?.trim() || null;
    this.setState({ where });
    console.error("[pulse-sandbox]", error, info.componentStack);
    try {
      document.documentElement.style.background = "#000";
      document.body.style.background = "#000";
      document.body.style.color = "#e8ecf4";
    } catch {
      /* ignore */
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const stack = this.state.error.stack?.trim();
    const where = this.state.where;
    const copyBlob = [this.state.error.message, stack, where]
      .filter(Boolean)
      .join("\n\n");
    return (
      <div className="boot-fail" style={shell} role="alert">
        <h1 style={{ fontSize: 20, margin: "0 0 8px", color: "#e8ecf4" }}>
          Pulse Sandbox broke
        </h1>
        <p style={muted}>
          Runtime error on the desk. Use <strong>Copy error</strong> — it grabs
          the message, JS stack, and React module trace when available.
        </p>
        <pre style={preBox}>{this.state.error.message}</pre>
        {stack ? (
          <pre style={{ ...preBox, marginTop: 10, opacity: 0.85, fontSize: 11 }}>
            {stack}
          </pre>
        ) : null}
        {where ? (
          <pre
            style={{
              ...preBox,
              marginTop: 10,
              opacity: 0.75,
              fontSize: 10,
            }}
          >
            {where}
          </pre>
        ) : null}
        <div>
          <button type="button" style={btn} onClick={() => window.location.reload()}>
            Reload desk
          </button>
          <button
            type="button"
            style={btn}
            onClick={() => {
              try {
                void navigator.clipboard.writeText(copyBlob);
              } catch {
                /* ignore */
              }
            }}
          >
            Copy error
          </button>
        </div>
      </div>
    );
  }
}
