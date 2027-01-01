import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';

export function ToastHost() {
  const { toasts } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-msg-in pointer-events-auto flex items-center gap-2 rounded-2xl border border-paper-line bg-[#FCF9F4]/95 px-4 py-2.5 text-xs font-medium text-[#1D1916] shadow-float backdrop-blur dark:border-paper-darkLine dark:bg-[#211E1B]/95 dark:text-[#F4EEE4]"
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          ) : (
            <Info className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
