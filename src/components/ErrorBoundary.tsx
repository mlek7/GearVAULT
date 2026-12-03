import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Unhandled application error:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F2F2F2] dark:bg-[#000000] text-black dark:text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-[28px] bg-[#FFFFFF] dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] p-7 text-center space-y-5 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FF2D20]/10 text-[#FF2D20] flex items-center justify-center font-mono text-lg font-semibold">
              !
            </div>
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93]">
                Lightbag Recovery
              </p>
              <h1 className="text-xl font-medium tracking-tight text-black dark:text-white">
                Something went wrong
              </h1>
              <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#8E8E93]">
                The app ran into an unexpected display issue. Your gear, shoots, and
                moodboards remain safely stored.
              </p>
            </div>
            {this.state.errorMessage && (
              <p className="rounded-[14px] bg-[#EBEBEB] dark:bg-[#1E1E1E] px-3.5 py-2.5 text-[11px] font-mono text-[#6E6E73] dark:text-[#8E8E93] break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 px-6 rounded-full bg-[#FF2D20] hover:bg-[#E02619] text-white text-xs font-medium tracking-tight transition-colors cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
