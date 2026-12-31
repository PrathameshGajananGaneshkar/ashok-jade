import {Component, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error): void {
    console.error('Application error caught by boundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] px-4 text-center text-[#221431]">
          <div className="max-w-sm space-y-4 rounded-3xl border border-[#E5D9BE] bg-[#FCF9F2] p-6 shadow-sm">
            <h1 className="font-display text-3xl font-bold text-[#2A0C46]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5A486C]">
              Please reload the page to continue viewing live rates.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[46px] w-full rounded-xl bg-[#2A0C46] px-4 text-sm font-semibold text-[#FBF4DC] hover:bg-[#3B1460] transition"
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
