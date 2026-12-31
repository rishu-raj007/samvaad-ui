import React from 'react';
import { Disc, Radio } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { StatusPanel } from './StatusPanel.jsx';
import { ChannelsPanel } from './ChannelsPanel.jsx';

export function UpdatesView() {
  const { updatesSubTab, setUpdatesSubTab } = useApp();

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[#FAF9F6] pb-16 dark:bg-[#0E141B] md:pb-0">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-5 dark:border-slate-800 dark:bg-[#131A22]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Updates</h1>
          <p className="text-[11px] text-slate-400">24h Status updates & independent Broadcast Channels</p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          <button
            onClick={() => setUpdatesSubTab('status')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              updatesSubTab === 'status'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2733] dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <Disc className="h-3.5 w-3.5" /> Status
          </button>
          <button
            onClick={() => setUpdatesSubTab('channels')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              updatesSubTab === 'channels'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2733] dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <Radio className="h-3.5 w-3.5" /> Channels
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden">
        {updatesSubTab === 'status' ? <StatusPanel /> : <ChannelsPanel />}
      </div>
    </div>
  );
}
