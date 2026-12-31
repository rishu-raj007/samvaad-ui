import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Download,
  EyeOff,
  FileText,
  Forward,
  MapPin,
  Mic,
  MoreHorizontal,
  Pause,
  Pin,
  Play,
  Radio,
  Reply,
  SmilePlus,
  Star,
  Trash2,
  Edit3,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { formatBytes, formatDuration, formatTime } from '../../utils/format.js';
import { GIF_LIBRARY, QUICK_REACTIONS } from '../../utils/stickers.js';

function VoiceBubble({ media, mine }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const waveform = media?.waveform || [22, 38, 56, 40, 72, 62, 48, 30, 58, 78, 50, 35, 25, 45, 65, 48, 32, 20];

  const toggle = () => {
    if (media?.url && audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setPlaying(true);
      }
      return;
    }
    // Smooth simulated playback for seeded demo voice notes without raw audio file
    if (playing) {
      clearInterval(timerRef.current);
      setPlaying(false);
    } else {
      setPlaying(true);
      const totalMs = Math.max(2000, (media?.durationSec || 8) * 1000);
      const start = Date.now() - (progress / 100) * totalMs;
      timerRef.current = setInterval(() => {
        const pct = Math.min(100, ((Date.now() - start) / totalMs) * 100);
        setProgress(pct);
        if (pct >= 100) {
          clearInterval(timerRef.current);
          setPlaying(false);
          setProgress(0);
        }
      }, 100);
    }
  };

  return (
    <div className="flex min-w-[210px] items-center gap-2.5 py-0.5">
      {media?.url && (
        <audio
          ref={audioRef}
          src={media.url}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration) setProgress((el.currentTime / el.duration) * 100);
          }}
          onEnded={() => { setPlaying(false); setProgress(0); }}
        />
      )}
      <button
        onClick={toggle}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
          mine ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-brand-600 text-white hover:bg-brand-700'
        }`}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex h-6 items-center gap-[2px]">
          {waveform.map((h, i) => {
            const pct = (i / waveform.length) * 100;
            const active = pct <= progress;
            return (
              <span
                key={i}
                className={`w-[3px] rounded-full transition-colors ${
                  active
                    ? mine ? 'bg-white' : 'bg-brand-600 dark:bg-teal-400'
                    : mine ? 'bg-white/35' : 'bg-slate-300 dark:bg-slate-600'
                }`}
                style={{ height: `${Math.max(20, Math.min(100, h))}%` }}
              />
            );
          })}
        </div>
        <div className={`flex items-center justify-between text-[10px] tabular-nums ${mine ? 'text-teal-100/80' : 'text-slate-500'}`}>
          <span className="inline-flex items-center gap-1"><Mic className="h-2.5 w-2.5" /> Voice note</span>
          <span>{formatDuration(media?.durationSec || 0)}</span>
        </div>
      </div>
    </div>
  );
}

export function MessageBubble({
  msg,
  conversation,
  allMessages,
  senderName,
  senderColor,
  showSender,
  highlighted,
  onReply,
  onEdit,
  onJumpTo,
  onAction,
}) {
  const { user, setMediaViewer, setForwardMessage, startDirectChatWith, toast } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reactOpen, setReactOpen] = useState(false);

  const mine = msg.senderId === user?._id;
  const isPinned = (conversation?.pinnedMessageIds || []).includes(msg._id);
  const isStarred = (msg.starredBy || []).includes(user?._id);
  const viewedOnce = (msg.viewedBy || []).includes(user?._id);

  const repliedMsg = useMemo(
    () => (msg.replyToId ? allMessages.find((m) => m._id === msg.replyToId) : null),
    [msg.replyToId, allMessages]
  );

  const groupedReactions = useMemo(() => {
    const map = new Map();
    for (const r of msg.reactions || []) {
      map.set(r.emoji, (map.get(r.emoji) || 0) + 1);
    }
    return Array.from(map.entries());
  }, [msg.reactions]);

  const readByOther = (msg.readBy || []).some((id) => id !== msg.senderId);
  const deliveredToOther = (msg.deliveredTo || []).some((id) => id !== msg.senderId);

  const openViewOnce = async () => {
    if (!mine && viewedOnce) return toast('This view-once media was already opened', 'info');
    try {
      const res = await onAction('open-view-once', msg);
      if (res?.media?.url) {
        setMediaViewer({ url: res.media.url, kind: msg.kind, name: res.media.name, viewOnce: true });
      } else {
        toast('View-once media opened and marked sealed', 'info');
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  if (msg.deletedForEveryone) {
    return (
      <div className={`flex ${mine ? 'justify-end' : 'justify-start'} px-3 py-0.5`}>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-3.5 py-2 text-xs italic text-slate-400 dark:border-slate-700 dark:bg-slate-900/40">
          This message was deleted
        </div>
      </div>
    );
  }

  const gifMeta = msg.kind === 'gif' ? GIF_LIBRARY.find((g) => g.id === msg.media?.gifId) || GIF_LIBRARY[0] : null;
  const isSticker = msg.kind === 'sticker';

  return (
    <div
      id={`msg-${msg._id}`}
      className={`group relative flex animate-msg-in flex-col px-3 py-0.5 md:px-6 ${mine ? 'items-end' : 'items-start'}`}
    >
      <div className={`relative flex max-w-[85%] items-end gap-1.5 sm:max-w-[70%] lg:max-w-[60%] ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Hover action toolbar */}
        <div
          className={`mb-1 flex items-center gap-0.5 rounded-full border border-slate-200/80 bg-white px-1 py-0.5 shadow-sm transition-opacity dark:border-slate-700 dark:bg-[#1A232E] ${
            menuOpen || reactOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <button
            onClick={() => { setReactOpen((v) => !v); setMenuOpen(false); }}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
            title="React"
          >
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onReply(msg)}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
            title="Reply"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => { setMenuOpen((v) => !v); setReactOpen(false); }}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
            title="More"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bubble */}
        <div
          className={`relative transition-all ${highlighted ? 'ring-2 ring-amber-400 ring-offset-2' : ''} ${
            isSticker
              ? 'bg-transparent p-0'
              : mine
                ? 'rounded-2xl rounded-br-md bg-gradient-to-br from-[#0D6E6E] to-[#0B5A5A] px-3.5 py-2 text-white shadow-soft'
                : 'rounded-2xl rounded-bl-md border border-slate-200/70 bg-white px-3.5 py-2 text-slate-800 shadow-soft dark:border-slate-800 dark:bg-[#1A232E] dark:text-slate-100'
          }`}
        >
          {showSender && !mine && !isSticker && (
            <div className="mb-0.5 text-[11px] font-bold" style={{ color: senderColor || '#0D6E6E' }}>
              {senderName}
            </div>
          )}

          {msg.forwarded && (
            <div className={`mb-1 flex items-center gap-1 text-[10px] italic ${mine ? 'text-teal-100/80' : 'text-slate-400'}`}>
              <Forward className="h-3 w-3" /> Forwarded
            </div>
          )}

          {msg.statusReplyRef && (
            <div className={`mb-1.5 rounded-lg border-l-2 px-2.5 py-1 text-[11px] ${mine ? 'border-teal-200 bg-white/10' : 'border-brand-500 bg-slate-50 dark:bg-slate-800/80'}`}>
              <div className="font-semibold opacity-80">Replied to status</div>
              <div className="truncate opacity-75">{msg.statusReplyRef.text || 'Media status'}</div>
            </div>
          )}

          {repliedMsg && (
            <button
              onClick={() => onJumpTo(repliedMsg._id)}
              className={`mb-1.5 block w-full rounded-lg border-l-2 px-2.5 py-1 text-left text-[11px] transition hover:opacity-90 ${
                mine ? 'border-teal-200 bg-white/10 text-teal-50' : 'border-brand-500 bg-slate-50 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300'
              }`}
            >
              <div className="font-semibold">{repliedMsg.senderId === user?._id ? 'You' : senderName}</div>
              <div className="truncate opacity-80">{repliedMsg.deletedForEveryone ? 'Deleted message' : repliedMsg.text || repliedMsg.kind}</div>
            </button>
          )}

          {/* View-once sealed bubble */}
          {msg.viewOnce ? (
            <button
              onClick={openViewOnce}
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left ${
                mine ? 'bg-white/15 hover:bg-white/25' : 'bg-brand-50 text-brand-800 hover:bg-brand-100 dark:bg-teal-950/50 dark:text-teal-200'
              }`}
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-full ${viewedOnce && !mine ? 'bg-slate-400/30' : mine ? 'bg-white/20' : 'bg-brand-600 text-white'}`}>
                <EyeOff className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold">
                  {viewedOnce && !mine ? 'Opened' : `View-once ${msg.kind}`}
                </div>
                <div className="text-[10px] opacity-75">
                  {viewedOnce && !mine ? 'Media expired after viewing' : 'Tap to open once'}
                </div>
              </div>
            </button>
          ) : msg.kind === 'image' && msg.media?.url ? (
            <div className="space-y-1.5">
              <img
                src={msg.media.url}
                alt={msg.media.name || 'Image'}
                onClick={() => setMediaViewer({ url: msg.media.url, kind: 'image', name: msg.media.name })}
                className="max-h-72 w-full cursor-pointer rounded-xl object-cover"
              />
              {msg.text && <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
            </div>
          ) : msg.kind === 'video' && msg.media?.url ? (
            <div className="space-y-1.5">
              <video src={msg.media.url} controls className="max-h-72 w-full rounded-xl" />
              {msg.text && <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
            </div>
          ) : msg.kind === 'document' ? (
            <a
              href={msg.media?.url || '#'}
              download={msg.media?.name || 'document'}
              className={`flex items-center gap-3 rounded-xl p-2.5 ${mine ? 'bg-white/15 hover:bg-white/20' : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80'}`}
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mine ? 'bg-white/20' : 'bg-brand-100 text-brand-700 dark:bg-teal-900/60 dark:text-teal-300'}`}>
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">{msg.media?.name || 'Document'}</div>
                <div className="text-[10px] opacity-75">{formatBytes(msg.media?.size || 0)}</div>
              </div>
              <Download className="h-4 w-4 shrink-0 opacity-80" />
            </a>
          ) : msg.kind === 'voice' ? (
            <VoiceBubble media={msg.media} mine={mine} />
          ) : msg.kind === 'sticker' ? (
            <img src={msg.media?.url} alt={msg.media?.label || 'Sticker'} className="h-36 w-36 drop-shadow-md" />
          ) : msg.kind === 'gif' && gifMeta ? (
            <div className={`flex h-32 w-52 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${gifMeta.bg} p-4 text-white shadow-inner`}>
              <span className="animate-float text-4xl">{gifMeta.emoji}</span>
              <span className="mt-2 rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-extrabold tracking-widest">{gifMeta.caption}</span>
            </div>
          ) : msg.kind === 'contact' && msg.contactCard ? (
            <div className={`min-w-[210px] rounded-xl p-2.5 ${mine ? 'bg-white/12' : 'bg-slate-50 dark:bg-slate-800/70'}`}>
              <div className="flex items-center gap-2.5">
                <Avatar name={msg.contactCard.name} color={msg.contactCard.avatarColor || '#0D6E6E'} size={36} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{msg.contactCard.name}</div>
                  <div className="truncate text-[11px] opacity-75">@{msg.contactCard.username}</div>
                </div>
              </div>
              {msg.contactCard.phone && (
                <div className="mt-1.5 text-[11px] opacity-80">{msg.contactCard.phone}</div>
              )}
              {msg.contactCard.userId && msg.contactCard.userId !== user?._id && (
                <button
                  onClick={() => startDirectChatWith({ _id: msg.contactCard.userId, name: msg.contactCard.name, username: msg.contactCard.username, avatarColor: msg.contactCard.avatarColor })}
                  className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    mine ? 'bg-white/20 hover:bg-white/30' : 'bg-brand-600 text-white hover:bg-brand-700'
                  }`}
                >
                  <MessageSquare className="h-3 w-3" /> Message directly
                </button>
              )}
            </div>
          ) : msg.kind === 'location' && msg.location ? (
            <div className="min-w-[230px] overflow-hidden rounded-xl">
              <div className="relative flex h-28 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-100 via-teal-100 to-sky-100 text-slate-800 dark:from-emerald-950 dark:via-teal-950 dark:to-slate-900 dark:text-teal-100">
                <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(13,110,110,.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(13,110,110,.25) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                {msg.location.isLive && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                    <Radio className="h-3 w-3 animate-pulse" /> LIVE
                  </span>
                )}
                <MapPin className="relative z-10 h-8 w-8 text-rose-600 drop-shadow" />
                <span className="relative z-10 mt-1 text-[10px] font-mono opacity-80">
                  {Number(msg.location.lat).toFixed(4)}, {Number(msg.location.lng).toFixed(4)}
                </span>
              </div>
              <div className={`flex items-center justify-between gap-2 px-2.5 py-2 text-[11px] ${mine ? 'bg-white/15' : 'bg-slate-50 dark:bg-slate-800/80'}`}>
                <span className="truncate font-semibold">{msg.location.label || 'Shared location'}</span>
                {msg.location.isLive && mine && (
                  <button
                    onClick={() => onAction('stop-location', msg)}
                    className="shrink-0 rounded bg-rose-500 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-600"
                  >
                    Stop
                  </button>
                )}
              </div>
            </div>
          ) : msg.kind === 'poll' && msg.poll ? (
            <div className="min-w-[240px] space-y-2">
              <div className="text-[13px] font-bold">{msg.poll.question}</div>
              <div className="text-[10px] opacity-75">
                {msg.poll.multiSelect ? 'Select one or more options' : 'Select one option'}
              </div>
              <div className="space-y-1.5">
                {(() => {
                  const totalVotes = (msg.poll.options || []).reduce((s, o) => s + (o.votes?.length || 0), 0);
                  return (msg.poll.options || []).map((opt) => {
                    const count = opt.votes?.length || 0;
                    const voted = (opt.votes || []).includes(user?._id);
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => onAction('vote', msg, opt.id)}
                        className={`relative w-full overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                          mine
                            ? voted ? 'border-white/70 bg-white/20' : 'border-white/25 bg-white/10 hover:bg-white/15'
                            : voted ? 'border-brand-500 bg-brand-50 dark:bg-teal-950/50' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div
                          className={`absolute inset-y-0 left-0 transition-all duration-300 ${mine ? 'bg-white/20' : 'bg-brand-500/15 dark:bg-teal-400/20'}`}
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="font-medium">{voted ? '✓ ' : ''}{opt.text}</span>
                          <span className="shrink-0 text-[10px] font-semibold tabular-nums opacity-80">{count} ({pct}%)</span>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
          ) : (
            <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
          )}

          {/* Meta footer */}
          <div
            className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
              isSticker
                ? 'rounded-full bg-white/80 px-2 py-0.5 text-slate-500 shadow-sm dark:bg-slate-900/80 dark:text-slate-300'
                : mine ? 'text-teal-100/80' : 'text-slate-400'
            }`}
          >
            {isPinned && <Pin className="h-2.5 w-2.5" />}
            {isStarred && <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />}
            {msg.expiresAt && <Clock className="h-2.5 w-2.5" title="Disappearing message" />}
            {msg.editedAt && <span className="italic">edited</span>}
            <span>{formatTime(msg.createdAt)}</span>
            {mine && (
              readByOther
                ? <CheckCheck className="h-3.5 w-3.5 text-teal-200" />
                : deliveredToOther
                  ? <CheckCheck className="h-3.5 w-3.5 opacity-65" />
                  : <Check className="h-3.5 w-3.5 opacity-65" />
            )}
          </div>
        </div>

        {/* Reaction picker popover */}
        {reactOpen && (
          <div
            className={`absolute -top-10 z-20 flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-elevated dark:border-slate-700 dark:bg-[#1E2733] ${
              mine ? 'right-0' : 'left-0'
            }`}
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => { onAction('react', msg, emoji); setReactOpen(false); }}
                className="rounded-full p-1 text-base transition hover:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Message context menu */}
        {menuOpen && (
          <div
            className={`absolute top-6 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-xs shadow-elevated dark:border-slate-700 dark:bg-[#1A232E] ${
              mine ? 'right-6' : 'left-6'
            }`}
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button onClick={() => { onReply(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
            <button onClick={() => { setForwardMessage(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
              <Forward className="h-3.5 w-3.5" /> Forward
            </button>
            <button onClick={() => { onAction('star', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
              <Star className="h-3.5 w-3.5" /> {isStarred ? 'Unstar' : 'Star message'}
            </button>
            <button onClick={() => { onAction('pin', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
              <Pin className="h-3.5 w-3.5" /> {isPinned ? 'Unpin' : 'Pin message'}
            </button>
            {mine && msg.kind === 'text' && (
              <button onClick={() => { onEdit(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            )}
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <button onClick={() => { onAction('delete-me', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
              <Trash2 className="h-3.5 w-3.5" /> Delete for me
            </button>
            {mine && (
              <button onClick={() => { onAction('delete-everyone', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                <Trash2 className="h-3.5 w-3.5" /> Delete for everyone
              </button>
            )}
          </div>
        )}
      </div>

      {/* Reactions bar */}
      {groupedReactions.length > 0 && (
        <div className={`mt-0.5 flex flex-wrap gap-1 ${mine ? 'mr-1' : 'ml-1'}`}>
          {groupedReactions.map(([emoji, count]) => (
            <button
              key={emoji}
              onClick={() => onAction('react', msg, emoji)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] shadow-sm transition hover:scale-105 dark:border-slate-700 dark:bg-[#1E2733]"
            >
              <span>{emoji}</span>
              {count > 1 && <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">{count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
