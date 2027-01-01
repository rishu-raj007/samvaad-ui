import React, { useEffect, useState } from 'react';
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Radio,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatDuration, formatRelativeTime } from '../../utils/format.js';

export function CallsView() {
  const { calls, contacts, conversations, refreshCalls, startCall, toast } = useApp();
  const [filter, setFilter] = useState('all'); // 'all' | 'missed'
  const [sfuInfo, setSfuInfo] = useState(null);

  useEffect(() => {
    api('/api/calls/mark-seen', { method: 'POST' }).then(refreshCalls).catch(() => {});
    api('/api/calls/sfu-config').then(setSfuInfo).catch(() => {});
  }, []);

  const visible = calls.filter((c) => (filter === 'missed' ? c.isMissed : true));
  const groups = conversations.filter((c) => c.type === 'group');

  return (
    <div className="folio-card flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-none pb-20 md:rounded-[28px] md:pb-0">
      <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-paper-line bg-[#FCF9F4] px-6 dark:border-paper-darkLine dark:bg-[#181614]">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Calls</h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">WebRTC Audio & Video Studio</p>
        </div>
        <div className="inline-flex rounded-2xl bg-paper-soft p-1 dark:bg-paper-darkSoft">
          {['all', 'missed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3.5 py-1 text-xs font-semibold capitalize transition ${
                filter === f ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white' : 'text-stone-500'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12 md:p-8">
        {/* Call History */}
        <div className="space-y-2.5 lg:col-span-7">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Call History</div>
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-paper-line p-10 text-center text-xs text-slate-400 dark:border-paper-darkLine">
              No {filter === 'missed' ? 'missed ' : ''}calls logged yet.
            </div>
          ) : (
            visible.map((call) => {
              const peer = call.peers?.[0];
              return (
                <div
                  key={call._id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-paper-line/70 bg-white p-3.5 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={call.displayTitle}
                      color={peer?.avatarColor || '#C2410C'}
                      size={42}
                      icon={call.isGroup ? <Users className="h-4 w-4" /> : null}
                    />
                    <div className="min-w-0">
                      <div className={`truncate text-sm font-bold ${call.isMissed ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                        {call.displayTitle}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        {call.isMissed ? (
                          <PhoneMissed className="h-3.5 w-3.5 text-rose-500" />
                        ) : call.direction === 'incoming' ? (
                          <PhoneIncoming className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <PhoneOutgoing className="h-3.5 w-3.5 text-brand-500" />
                        )}
                        <span className="capitalize">{call.status}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(call.startedAt)}</span>
                        {call.durationSec > 0 && (
                          <>
                            <span>·</span>
                            <span className="tabular-nums">{formatDuration(call.durationSec)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        peer
                          ? startCall({ peer, callType: 'audio', conversationId: call.conversationId })
                          : toast('Open a group to start a group call', 'info')
                      }
                      className="rounded-xl p-2 text-brand-600 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-600/20"
                      title="Call back (audio)"
                    >
                      <Phone className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() =>
                        peer
                          ? startCall({ peer, callType: 'video', conversationId: call.conversationId })
                          : toast('Open a group to start a group call', 'info')
                      }
                      className="rounded-xl p-2 text-brand-600 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-600/20"
                      title="Call back (video)"
                    >
                      <Video className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Quick Dial & SFU Group Calls */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-paper-line/80 bg-white p-5 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
            <h3 className="text-sm font-bold">Start a Call</h3>
            <div className="mt-3 space-y-2">
              {contacts.map((c) => (
                <div key={c.contactUserId} className="flex items-center justify-between rounded-xl px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={c.user?.name} color={c.user?.avatarColor} size={34} />
                    <div>
                      <div className="text-xs font-semibold">{c.user?.name}</div>
                      <div className="text-[10px] text-slate-400">@{c.user?.username}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => startCall({ peer: c.user, callType: 'audio' })} className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-300">
                      <Phone className="h-4 w-4" />
                    </button>
                    <button onClick={() => startCall({ peer: c.user, callType: 'video' })} className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-300">
                      <Video className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Group Calling SFU Status */}
          <div className="rounded-3xl border border-paper-line/80 bg-white p-5 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold"><Radio className="h-4 w-4 text-brand-600" /> Group SFU Calls</h3>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
                {sfuInfo?.configured ? 'LiveKit Active' : 'Mesh Ready'}
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {sfuInfo?.note || 'Self-hosted SFU configuration ready via LiveKit Docker profile for scalable group calls.'}
            </p>
            {groups.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {groups.slice(0, 3).map((g) => (
                  <button
                    key={g._id}
                    onClick={() => startCall({ peer: null, isGroup: true, callType: 'video', conversationId: g._id, targetUserIds: g.participants })}
                    className="flex w-full items-center justify-between rounded-xl border border-paper-line px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-paper-darkLine dark:hover:bg-slate-800"
                  >
                    <span>{g.title}</span>
                    <span className="text-brand-600 dark:text-brand-300">Launch Room</span>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Supports Silence Unknown Callers privacy rule
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
