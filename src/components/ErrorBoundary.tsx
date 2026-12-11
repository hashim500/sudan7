import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || '';
    const isQuota = raw.toLowerCase().includes('quota exceeded');
    return {
      hasError: true,
      isQuotaError: isQuota,
      message: isQuota
        ? 'تم الوصول إلى الحد اليومي المجاني لقاعدة البيانات. يتم تجديد الحصة تلقائياً في اليوم التالي.'
        : 'حدث خطأ غير متوقع أثناء تحميل البيانات. يرجى إعادة تحميل الصفحة.',
    };
  }

  override componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error.message);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900 dark:bg-[#0b0f14] dark:text-slate-100"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#C8102E]/40 bg-white p-8 text-center shadow-2xl dark:bg-[#131a24]">
            <AlertCircle className="mx-auto h-12 w-12 text-[#C8102E]" />
            <h1 className="text-xl font-extrabold">
              {this.state.isQuotaError
                ? 'تم بلوغ الحد اليومي لقاعدة البيانات'
                : 'تعذر إكمال العرض'}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#007A3D] px-6 py-2.5 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              <RotateCcw className="h-4 w-4" />
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
