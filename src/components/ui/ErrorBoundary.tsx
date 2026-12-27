import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Family Nest ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading your family workspace.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database access error (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
        }
      } catch {
        friendly = this.state.message || friendly;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--fn-bg)] text-[var(--fn-text)] p-6">
          <div className="max-w-md w-full fn-card rounded-3xl p-8 text-center space-y-5">
            <h1 className="font-display text-xl font-semibold">Unable to complete action</h1>
            <p className="text-sm text-[var(--fn-text-secondary)] leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-xl bg-[var(--fn-accent)] text-[var(--fn-accent-fg)] text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Family Nest
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
