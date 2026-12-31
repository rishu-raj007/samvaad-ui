import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';

export function ToastHost() {
  const { toasts } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-msg-in pointer-events-auto flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/95 px-4 py-2 text-xs font-medium text-slate-800 shadow-elevated backdrop-blur dark:border-slate-700 dark:bg-[#1A232E]/95 dark:text-slate-100"
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-500" />
          ) : (
            <Info className="h-4 w-4 text-brand-500" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
