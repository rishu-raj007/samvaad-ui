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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setQrModal(null)}>
      <div
        className="folio-card w-full max-w-sm p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            {qrModal.badge && (
              <span className="mb-1.5 inline-block rounded-full bg-brand-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
                {qrModal.badge}
              </span>
            )}
            <h3 className="font-display text-xl font-semibold tracking-tight">{qrModal.title}</h3>
            {qrModal.subtitle && <p className="text-xs text-stone-500 dark:text-stone-400">{qrModal.subtitle}</p>}
          </div>
          <button
            onClick={() => setQrModal(null)}
            className="rounded-xl p-1.5 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-paper-line bg-paper-bg/80 p-6 dark:border-paper-darkLine dark:bg-paper-darkSoft">
          <div className="rounded-2xl bg-white p-4 shadow-soft">
            <QRCodeSVG value={qrModal.value || qrModal.link || 'samvaad'} size={184} fgColor="#3D1C0E" level="M" />
          </div>
          <p className="mt-3 max-w-full truncate font-mono text-[11px] text-stone-500 dark:text-stone-400">
            {qrModal.link || qrModal.value}
          </p>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={copyLink}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
          <button
            onClick={shareLink}
            className="flex items-center justify-center rounded-2xl border border-paper-line px-4 py-2.5 text-sm transition hover:bg-paper-soft dark:border-paper-darkLine dark:hover:bg-paper-darkSoft"
            title="Share invite"
          >
            <Share2 className="h-4 w-4" />
          </button>
          {qrModal.onReset && (
            <button
              onClick={qrModal.onReset}
              className="flex items-center justify-center rounded-2xl border border-paper-line px-3 py-2.5 text-stone-600 transition hover:bg-paper-soft dark:border-paper-darkLine dark:text-stone-300 dark:hover:bg-paper-darkSoft"
              title="Reset invite token"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
          <Link2 className="h-3 w-3" /> Opens directly in Samvaad without friend requests.
        </p>
      </div>
    </div>
  );
}
