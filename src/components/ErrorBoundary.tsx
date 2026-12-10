import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <div className="solid-card rounded-[28px] p-8 max-w-md w-full space-y-4">
            <h1 className="text-xl font-bold">Translate Bee encountered an issue</h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Your local data and offline phrasebooks are safe. Reload to resume interpreting.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] text-sm font-semibold cursor-pointer"
            >
              Reload Translate Bee
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
