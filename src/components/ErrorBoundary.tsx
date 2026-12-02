import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        readable = `Lỗi đồng bộ dữ liệu (${parsed.operationType || 'firebase'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF6EE]">
          <div className="max-w-md w-full rounded-2xl border-4 border-[#7D4F24] bg-[#F6E7C8] p-6 text-center space-y-4 shadow-xl">
            <h1 className="font-display text-2xl font-bold text-[#2D1B0E]">
              Happy Farm
            </h1>
            <p className="text-sm text-[#5B4128] break-words">
              {this.state.message || 'Đã xảy ra sự cố bất ngờ khi tải nông trại.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#5C8D58] text-white hover:bg-[#4B7648] cursor-pointer"
            >
              Tải lại nông trại
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
