import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('Quota exceeded')) {
        friendly =
          'Daily database quota has been reached. Quota resets tomorrow, and you can continue exploring air quality telemetry after reloading.';
      } else if (friendly.startsWith('{') && friendly.includes('operationType')) {
        try {
          const parsed = JSON.parse(friendly);
          friendly = `Database access check (${parsed.operationType} on ${parsed.path || 'record'}): ${parsed.error}`;
        } catch {
          // Keep original message
        }
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFBF9] dark:bg-[#0D1110] p-6">
          <div className="max-w-lg w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700 dark:text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-semibold font-display">Something interrupted the session</h2>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload BreatheWise AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
