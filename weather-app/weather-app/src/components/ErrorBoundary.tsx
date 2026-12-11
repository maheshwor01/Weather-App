import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: Error, i: ErrorInfo) { console.error(e, i); }
  render() {
    return this.state.failed ? (
      <div role="alert" className="mx-auto max-w-md p-8 text-center">
        <p className="text-lg font-semibold">Something went wrong</p>
        <button className="btn mt-4" onClick={() => location.reload()}>Reload app</button>
      </div>
    ) : this.props.children;
  }
}
