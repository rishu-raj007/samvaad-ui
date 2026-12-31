import React from 'react';
import { Download, EyeOff, X } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';

export function MediaViewer() {
  const { mediaViewer, setMediaViewer } = useApp();
  if (!mediaViewer) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/92 p-4 backdrop-blur-md"
      onClick={() => setMediaViewer(null)}
    >
      <div className="mb-4 flex w-full max-w-4xl items-center justify-between text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          {mediaViewer.viewOnce && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/40">
              <EyeOff className="h-3.5 w-3.5" /> View once — closes permanently
            </span>
          )}
          {!mediaViewer.viewOnce && <span className="text-sm font-medium text-slate-200">{mediaViewer.name || 'Media preview'}</span>}
        </div>
        <div className="flex items-center gap-2">
          {!mediaViewer.viewOnce && mediaViewer.url && (
            <a
              href={mediaViewer.url}
              download={mediaViewer.name || 'download'}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
              title="Download"
            >
              <Download className="h-4 w-4" />
            </a>
          )}
          <button onClick={() => setMediaViewer(null)} className="rounded-full bg-white/10 p-2 hover:bg-white/20">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex max-h-[80vh] max-w-4xl items-center justify-center" onClick={(e) => e.stopPropagation()}>
        {mediaViewer.kind === 'video' ? (
          <video src={mediaViewer.url} controls autoPlay className="max-h-[78vh] rounded-2xl shadow-2xl" />
        ) : (
          <img src={mediaViewer.url} alt={mediaViewer.name || 'Preview'} className="max-h-[78vh] rounded-2xl object-contain shadow-2xl" />
        )}
      </div>
    </div>
  );
}
