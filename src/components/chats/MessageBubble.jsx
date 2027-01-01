import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Download,
  Edit3,
  EyeOff,
  FileText,
  Forward,
  MapPin,
  MessageSquare,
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
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { formatBytes, formatDuration, formatTime } from '../../utils/format.js';
import { GIF_LIBRARY, QUICK_REACTIONS } from '../../utils/stickers.js';

function VoiceCard({ media, mine }) {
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
    <div className="flex min-w-[230px] items-center gap-3 py-1">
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
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
          mine ? 'bg-brand-600 text-white hover:bg-brand-700' : 'bg-ink-600 text-white hover:bg-ink-700'
        }`}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex h-6 items-center gap-[3px]">
          {waveform.map((h, i) => {
            const active = (i / waveform.length) * 100 <= progress;
            return (
              <span
                key={i}
                className={`w-[3px] rounded-sm transition-colors ${
                  active
                    ? mine ? 'bg-brand-600 dark:bg-brand-400' : 'bg-ink-600 dark:bg-ink-400'
                    : 'bg-stone-300 dark:bg-stone-600'
                }`}
                style={{ height: `${Math.max(20, Math.min(100, h))}%` }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] tabular-nums text-stone-500">
          <span className="inline-flex items-center gap-1"><Mic className="h-2.5 w-2.5" /> Voice Memo</span>
          <span>{formatDuration(media?.durationSec || 0)}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Editorial Dialogue Turn Card — NO WhatsApp/Telegram speech-bubble tails!
 * Crisp journal-entry cards anchored by vertical vermilion (You) or indigo (Peer) accent spines.
 */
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
    for (const r of msg.reactions || []) map.set(r.emoji, (map.get(r.emoji) || 0) + 1);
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
      <div className="px-4 py-1 md:px-7">
        <div className="max-w-lg rounded-xl border border-dashed border-paper-line px-3.5 py-2 font-mono text-[11px] italic text-stone-400 dark:border-paper-darkLine">
          — entry withdrawn by sender —
        </div>
      </div>
    );
  }

  const gifMeta = msg.kind === 'gif' ? GIF_LIBRARY.find((g) => g.id === msg.media?.gifId) || GIF_LIBRARY[0] : null;
  const isSticker = msg.kind === 'sticker';
  const displaySender = mine ? 'You' : senderName;

  return (
    <article
      id={`msg-${msg._id}`}
      className={`group relative animate-msg-in px-3 py-1 transition md:px-7 ${mine ? 'flex justify-end' : 'flex justify-start'}`}
    >
      <div className={`relative flex max-w-[92%] flex-col sm:max-w-[78%] lg:max-w-[68%] ${mine ? 'items-end' : 'items-start'}`}>
        {/* Card header (shown cleanly for cluster starts or always subtly) */}
        <div className={`mb-1 flex items-center gap-2 px-1 text-[10px] ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
          {(showSender || !mine || mine) && (
            <span
              className="font-semibold tracking-wide"
              style={{ color: mine ? '#C2410C' : senderColor || '#3730A3' }}
            >
              {displaySender}
            </span>
          )}
          <span className="font-mono tabular-nums text-stone-400">{formatTime(msg.createdAt)}</span>
          {msg.editedAt && <span className="font-mono italic text-stone-400">edited</span>}
          {isPinned && <Pin className="h-2.5 w-2.5 text-brand-600" />}
          {isStarred && <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />}
          {msg.expiresAt && <Clock className="h-2.5 w-2.5 text-amber-600" title="Disappearing note" />}
          {mine && (
            readByOther
              ? <CheckCheck className="h-3 w-3 text-brand-600 dark:text-brand-400" />
              : deliveredToOther
                ? <CheckCheck className="h-3 w-3 text-stone-400" />
                : <Check className="h-3 w-3 text-stone-400" />
          )}
        </div>

        {/* Turn Surface with Vertical Accent Spine */}
        <div className={`relative flex items-start gap-2 ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
          <div
            className={`relative transition-all ${highlighted ? 'ring-2 ring-amber-500 ring-offset-2' : ''} ${
              isSticker
                ? 'bg-transparent p-0'
                : mine
                  ? 'rounded-2xl rounded-tr-sm border border-brand-200/80 border-r-[3.5px] border-r-brand-600 bg-[#FFF7F1] px-4 py-2.5 text-[#1D1916] shadow-soft dark:border-brand-800/60 dark:border-r-brand-400 dark:bg-[#241A15] dark:text-[#F4EEE4]'
                  : 'rounded-2xl rounded-tl-sm border border-paper-line border-l-[3.5px] border-l-ink-600 bg-[#FFFFFF] px-4 py-2.5 text-[#1D1916] shadow-soft dark:border-paper-darkLine dark:border-l-ink-400 dark:bg-[#1E1C19] dark:text-[#F4EEE4]'
            }`}
          >
            {msg.forwarded && (
              <div className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-stone-400">
                <Forward className="h-3 w-3" /> Forwarded
              </div>
            )}

            {msg.statusReplyRef && (
              <div className="mb-2 rounded-xl border-l-2 border-brand-500 bg-paper-soft/70 px-3 py-1.5 text-[11px] dark:bg-paper-darkSoft">
                <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">Status reply</div>
                <div className="truncate text-stone-600 dark:text-stone-300">{msg.statusReplyRef.text || 'Media status'}</div>
              </div>
            )}

            {repliedMsg && (
              <button
                onClick={() => onJumpTo(repliedMsg._id)}
                className="mb-2 block w-full rounded-xl border-l-2 border-ink-500 bg-paper-soft/75 px-3 py-1.5 text-left text-[11px] transition hover:bg-paper-soft dark:bg-paper-darkSoft"
              >
                <div className="font-semibold text-ink-600 dark:text-ink-400">
                  {repliedMsg.senderId === user?._id ? 'You' : senderName}
                </div>
                <div className="truncate text-stone-600 dark:text-stone-300">
                  {repliedMsg.deletedForEveryone ? 'Withdrawn entry' : repliedMsg.text || repliedMsg.kind}
                </div>
              </button>
            )}

            {/* Content Types */}
            {msg.viewOnce ? (
              <button
                onClick={openViewOnce}
                className="flex items-center gap-3 rounded-xl bg-amber-50 px-3 py-2 text-left text-amber-900 transition hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${viewedOnce && !mine ? 'bg-stone-300/40' : 'bg-amber-500 text-white'}`}>
                  <EyeOff className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">{viewedOnce && !mine ? 'Opened & sealed' : `View-once ${msg.kind}`}</div>
                  <div className="font-mono text-[10px] opacity-75">{viewedOnce && !mine ? 'Expired after viewing' : 'Tap to view once'}</div>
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
                className="flex items-center gap-3 rounded-xl border border-paper-line bg-paper-bg/70 p-2.5 hover:bg-paper-soft dark:border-paper-darkLine dark:bg-paper-darkSoft"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold">{msg.media?.name || 'Document'}</div>
                  <div className="font-mono text-[10px] text-stone-400">{formatBytes(msg.media?.size || 0)}</div>
                </div>
                <Download className="h-4 w-4 shrink-0 text-stone-500" />
              </a>
            ) : msg.kind === 'voice' ? (
              <VoiceCard media={msg.media} mine={mine} />
            ) : msg.kind === 'sticker' ? (
              <img src={msg.media?.url} alt={msg.media?.label || 'Sticker'} className="h-36 w-36 drop-shadow-md" />
            ) : msg.kind === 'gif' && gifMeta ? (
              <div className={`flex h-32 w-52 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${gifMeta.bg} p-4 text-white`}>
                <span className="animate-float text-4xl">{gifMeta.emoji}</span>
                <span className="mt-2 rounded-md bg-black/25 px-3 py-0.5 font-mono text-[10px] font-bold tracking-widest">{gifMeta.caption}</span>
              </div>
            ) : msg.kind === 'contact' && msg.contactCard ? (
              <div className="min-w-[220px] rounded-xl border border-paper-line bg-paper-bg/60 p-3 dark:border-paper-darkLine dark:bg-paper-darkSoft">
                <div className="flex items-center gap-2.5">
                  <Avatar name={msg.contactCard.name} color={msg.contactCard.avatarColor || '#C2410C'} size={36} />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{msg.contactCard.name}</div>
                    <div className="truncate font-mono text-[10px] text-stone-500">@{msg.contactCard.username}</div>
                  </div>
                </div>
                {msg.contactCard.phone && <div className="mt-2 font-mono text-[11px] text-stone-600 dark:text-stone-300">{msg.contactCard.phone}</div>}
                {msg.contactCard.userId && msg.contactCard.userId !== user?._id && (
                  <button
                    onClick={() => startDirectChatWith({ _id: msg.contactCard.userId, name: msg.contactCard.name, username: msg.contactCard.username, avatarColor: msg.contactCard.avatarColor })}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D1916] py-1.5 text-[11px] font-semibold text-white hover:bg-brand-600 dark:bg-brand-600"
                  >
                    <MessageSquare className="h-3 w-3" /> Open dialogue
                  </button>
                )}
              </div>
            ) : msg.kind === 'location' && msg.location ? (
              <div className="min-w-[240px] overflow-hidden rounded-xl border border-paper-line dark:border-paper-darkLine">
                <div className="relative flex h-28 flex-col items-center justify-center bg-gradient-to-br from-amber-100 via-orange-50 to-indigo-100 dark:from-[#261D17] dark:via-[#1E1916] dark:to-[#181B2C]">
                  <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(194,65,12,.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(194,65,12,.22) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                  {msg.location.isLive && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                      <Radio className="h-3 w-3 animate-pulse" /> LIVE
                    </span>
                  )}
                  <MapPin className="relative z-10 h-8 w-8 text-brand-600 drop-shadow" />
                  <span className="relative z-10 mt-1 font-mono text-[10px] opacity-80">
                    {Number(msg.location.lat).toFixed(4)}, {Number(msg.location.lng).toFixed(4)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-paper-bg/80 px-3 py-2 text-[11px] dark:bg-paper-darkSoft">
                  <span className="truncate font-semibold">{msg.location.label || 'Shared location'}</span>
                  {msg.location.isLive && mine && (
                    <button onClick={() => onAction('stop-location', msg)} className="shrink-0 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Stop
                    </button>
                  )}
                </div>
              </div>
            ) : msg.kind === 'poll' && msg.poll ? (
              <div className="min-w-[260px] space-y-2.5">
                <div className="font-display text-[15px] font-semibold leading-snug">{msg.poll.question}</div>
                <div className="font-mono text-[9px] uppercase tracking-wider text-stone-400">
                  {msg.poll.multiSelect ? 'Multi-choice ballot' : 'Single-choice ballot'}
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
                          className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition ${
                            voted
                              ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-600/20'
                              : 'border-paper-line hover:bg-paper-bg dark:border-paper-darkLine dark:hover:bg-paper-darkSoft'
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-brand-500/15 transition-all duration-300 dark:bg-brand-400/20"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="font-medium">{voted ? '✓ ' : ''}{opt.text}</span>
                            <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-stone-500">{pct}% ({count})</span>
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
          </div>

          {/* Floating quick actions */}
          <div
            className={`mt-1 flex items-center gap-0.5 rounded-xl border border-paper-line bg-[#FCF9F4] p-0.5 shadow-soft transition-opacity dark:border-paper-darkLine dark:bg-paper-darkSoft ${
              menuOpen || reactOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <button onClick={() => { setReactOpen((v) => !v); setMenuOpen(false); }} className="rounded-lg p-1 text-stone-400 hover:bg-paper-soft hover:text-brand-600" title="React">
              <SmilePlus className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => onReply(msg)} className="rounded-lg p-1 text-stone-400 hover:bg-paper-soft hover:text-brand-600" title="Reply">
              <Reply className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => { setMenuOpen((v) => !v); setReactOpen(false); }} className="rounded-lg p-1 text-stone-400 hover:bg-paper-soft hover:text-brand-600" title="More">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Reaction Picker */}
        {reactOpen && (
          <div className={`absolute -top-9 z-20 flex items-center gap-0.5 rounded-2xl border border-paper-line bg-[#FCF9F4] px-2 py-1 shadow-float dark:border-paper-darkLine dark:bg-paper-darkSoft ${mine ? 'right-0' : 'left-0'}`}>
            {QUICK_REACTIONS.map((emoji) => (
              <button key={emoji} onClick={() => { onAction('react', msg, emoji); setReactOpen(false); }} className="rounded-lg p-1 text-base transition hover:scale-125">
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Action Menu */}
        {menuOpen && (
          <div
            className={`absolute top-8 z-20 w-44 overflow-hidden rounded-2xl border border-paper-line bg-[#FCF9F4] py-1 text-xs shadow-float dark:border-paper-darkLine dark:bg-[#1F1C18] ${mine ? 'right-8' : 'left-8'}`}
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button onClick={() => { onReply(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
            <button onClick={() => { setForwardMessage(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
              <Forward className="h-3.5 w-3.5" /> Forward
            </button>
            <button onClick={() => { onAction('star', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
              <Star className="h-3.5 w-3.5" /> {isStarred ? 'Unstar' : 'Star note'}
            </button>
            <button onClick={() => { onAction('pin', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
              <Pin className="h-3.5 w-3.5" /> {isPinned ? 'Unpin' : 'Pin note'}
            </button>
            {mine && msg.kind === 'text' && (
              <button onClick={() => { onEdit(msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            )}
            <div className="my-1 border-t border-paper-line dark:border-paper-darkLine" />
            <button onClick={() => { onAction('delete-me', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30">
              <Trash2 className="h-3.5 w-3.5" /> Delete for me
            </button>
            {mine && (
              <button onClick={() => { onAction('delete-everyone', msg); setMenuOpen(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30">
                <Trash2 className="h-3.5 w-3.5" /> Withdraw for all
              </button>
            )}
          </div>
        )}

        {/* Reaction Chips */}
        {groupedReactions.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1 px-1">
            {groupedReactions.map(([emoji, count]) => (
              <button
                key={emoji}
                onClick={() => onAction('react', msg, emoji)}
                className="inline-flex items-center gap-1 rounded-lg border border-paper-line bg-[#FCF9F4] px-2 py-0.5 text-[11px] shadow-sm transition hover:scale-105 dark:border-paper-darkLine dark:bg-paper-darkSoft"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="font-mono text-[10px] font-semibold tabular-nums text-stone-600 dark:text-stone-300">{count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
