import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Link2, RefreshCw, Share2, X } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';

export function QrCodeModal() {
  const { qrModal, setQrModal, toast } = useApp();
  const [copied, setCopied] = useState(false);

  if (!qrModal) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrModal.link || qrModal.value);
      setCopied(true);
      toast('Invitation link copied', 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast('Could not copy link', 'error');
    }
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: qrModal.title, text: qrModal.subtitle, url: qrModal.link || qrModal.value });
        return;
      } catch {}
    }
    copyLink();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setQrModal(null)}>
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white p-6 shadow-elevated dark:border-slate-800 dark:bg-[#141B23]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            {qrModal.badge && (
              <span className="mb-1 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-teal-300">
                {qrModal.badge}
              </span>
            )}
            <h3 className="text-lg font-bold tracking-tight">{qrModal.title}</h3>
            {qrModal.subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{qrModal.subtitle}</p>}
          </div>
          <button
            onClick={() => setQrModal(null)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F6F2] p-6 dark:bg-[#0D1319]">
          <div className="rounded-2xl bg-white p-4 shadow-soft">
            <QRCodeSVG value={qrModal.value || qrModal.link || 'aajkal'} size={184} fgColor="#0B3B3B" level="M" />
          </div>
          <p className="mt-3 max-w-full truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {qrModal.link || qrModal.value}
          </p>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={copyLink}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
          <button
            onClick={shareLink}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Share invite"
          >
            <Share2 className="h-4 w-4" />
          </button>
          {qrModal.onReset && (
            <button
              onClick={qrModal.onReset}
              className="flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Reset invite token"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <Link2 className="h-3 w-3" /> Anyone with this link can open it without friend requests.
        </p>
      </div>
    </div>
  );
}
