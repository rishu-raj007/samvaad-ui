import React from 'react';
import { Disc, Radio } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { StatusPanel } from './StatusPanel.jsx';
import { ChannelsPanel } from './ChannelsPanel.jsx';

export function UpdatesView() {
  const { updatesSubTab, setUpdatesSubTab } = useApp();

  return (
    <div className="folio-card flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-none pb-20 md:rounded-[28px] md:pb-0">
      <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-paper-line bg-[#FCF9F4] px-6 dark:border-paper-darkLine dark:bg-[#181614]">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Updates</h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">24h Status & Independent Broadcast Channels</p>
        </div>
        <div className="inline-flex rounded-2xl bg-paper-soft p-1 dark:bg-paper-darkSoft">
          <button
            onClick={() => setUpdatesSubTab('status')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              updatesSubTab === 'status'
                ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
            }`}
          >
            <Disc className="h-3.5 w-3.5" /> Status
          </button>
          <button
            onClick={() => setUpdatesSubTab('channels')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              updatesSubTab === 'channels'
                ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white'
                : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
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
