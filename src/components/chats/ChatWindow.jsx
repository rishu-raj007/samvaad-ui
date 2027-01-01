import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Flag,
  Info,
  Lock,
  Megaphone,
  Phone,
  Pin,
  Search,
  ShieldAlert,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { MessageBubble } from './MessageBubble.jsx';
import { Composer } from './Composer.jsx';
import { formatTimerLabel } from '../../utils/format.js';

export function ChatWindow({ conversation, onBackMobile }) {
  const {
    user,
    pendingPeer,
    messagesByConv,
    setMessagesByConv,
    typingByConv,
    onlineIds,
    infoOpen,
    setInfoOpen,
    startCall,
    refreshConversations,
    toast,
  } = useApp();

  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedId, setHighlightedId] = useState(null);
  const endRef = useRef(null);

  const isPending = !conversation && Boolean(pendingPeer);
  const messages = conversation ? messagesByConv[conversation._id] || [] : [];
  const typing = conversation ? typingByConv[conversation._id] : null;

  const participantMap = useMemo(() => {
    const map = new Map();
    if (conversation?.participantsInfo) {
      for (const p of conversation.participantsInfo) map.set(p._id, p);
    }
    return map;
  }, [conversation]);

  const pinnedMsg = useMemo(() => {
    const ids = conversation?.pinnedMessageIds || [];
    if (!ids.length) return null;
    return messages.find((m) => m._id === ids[ids.length - 1]) || null;
  }, [conversation?.pinnedMessageIds, messages]);

  const filteredMsgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) => (m.text || '').toLowerCase().includes(q) || (m.poll?.question || '').toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?._id, messages.length]);

  const jumpToMessage = (id) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedId(id);
      setTimeout(() => setHighlightedId(null), 1600);
    }
  };

  const handleAction = async (action, msg, extra) => {
    if (action === 'react') {
      const res = await api(`/api/messages/${msg._id}/react`, { method: 'POST', body: { emoji: extra } });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
    } else if (action === 'star') {
      const res = await api(`/api/messages/${msg._id}/star`, { method: 'POST' });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
      toast((res.message.starredBy || []).includes(user._id) ? 'Note starred' : 'Star removed', 'success');
    } else if (action === 'pin') {
      await api(`/api/messages/${msg._id}/pin`, { method: 'POST' });
      await refreshConversations();
      toast('Pin updated', 'success');
    } else if (action === 'vote') {
      const res = await api(`/api/messages/${msg._id}/vote`, { method: 'POST', body: { optionId: extra } });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
    } else if (action === 'delete-me') {
      await api(`/api/messages/${msg._id}?scope=me`, { method: 'DELETE' });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).filter((m) => m._id !== msg._id),
      }));
    } else if (action === 'delete-everyone') {
      const res = await api(`/api/messages/${msg._id}?scope=everyone`, { method: 'DELETE' });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
    } else if (action === 'open-view-once') {
      const res = await api(`/api/messages/${msg._id}/open-view-once`, { method: 'POST' });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
      return res;
    } else if (action === 'stop-location') {
      const res = await api(`/api/messages/${msg._id}/location`, { method: 'PATCH', body: { stopped: true } });
      setMessagesByConv((prev) => ({
        ...prev,
        [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m._id === msg._id ? res.message : m)),
      }));
      toast('Live location sharing stopped', 'info');
    }
  };

  if (!conversation && !pendingPeer) {
    return (
      <div className="folio-card dialogue-paper hidden flex-1 flex-col items-center justify-center p-10 text-center md:flex">
        <div className="max-w-md space-y-4">
          <span className="inline-block rounded-full border border-brand-200 bg-brand-50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-700 dark:border-brand-800 dark:bg-brand-600/15 dark:text-brand-300">
            Samvaad Dialogue Studio
          </span>
          <h2 className="font-display text-3xl font-medium tracking-tight text-[#1D1916] dark:text-[#F4EEE4]">
            Choose a dialogue to open your desk.
          </h2>
          <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            Start a direct conversation by mobile number or <code className="font-mono text-brand-700 dark:text-brand-300">@username</code>. Zero friend requests, zero feeds — pure focused communication.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2 font-mono text-[10px] text-stone-400">
            <Lock className="h-3.5 w-3.5 text-brand-600" /> Disappearing timers · Unknown-sender inbox · View-once media
          </div>
        </div>
      </div>
    );
  }

  const peer = isPending ? pendingPeer : conversation.peerUser;
  const title = isPending ? pendingPeer.name : conversation.displayTitle;
  const color = isPending ? pendingPeer.avatarColor : conversation.displayAvatarColor;
  const isOnline = peer ? onlineIds.has(peer._id) || peer.online : false;
  const isGroup = conversation && (conversation.type === 'group' || conversation.type === 'announcement');
  const isSelf = conversation?.type === 'self';
  const canPost =
    !conversation?.isAnnouncementOnly ||
    (conversation.admins || []).includes(user._id) ||
    (conversation.moderators || []).includes(user._id);

  const acceptUnknown = async () => {
    await api(`/api/chats/${conversation._id}/accept-unknown`, { method: 'POST' });
    await refreshConversations();
    toast('Moved to main dialogues index', 'success');
  };

  const blockPeer = async () => {
    if (!peer) return;
    await api(`/api/users/block/${peer._id}`, { method: 'POST' });
    await refreshConversations();
    toast(`Blocked @${peer.username}`, 'info');
  };

  const reportPeer = async () => {
    if (!peer) return;
    await api('/api/users/report', {
      method: 'POST',
      body: { targetUserId: peer._id, conversationId: conversation?._id, reason: 'Unsolicited spam message' },
    });
    toast('Sender reported to safety review', 'success');
  };

  return (
    <div className="folio-card flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-none md:rounded-[28px]">
      {/* Header */}
      <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-paper-line bg-[#FCF9F4]/95 px-4 backdrop-blur dark:border-paper-darkLine dark:bg-[#181614]/95 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={onBackMobile} className="rounded-xl p-1.5 text-stone-500 hover:bg-paper-soft md:hidden">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button onClick={() => conversation && setInfoOpen((v) => !v)} className="flex min-w-0 items-center gap-3 text-left">
            <Avatar
              name={title}
              color={color}
              url={peer?.avatarUrl}
              size={42}
              online={Boolean(peer && isOnline && !isSelf)}
              icon={conversation?.isAnnouncementOnly ? <Megaphone className="h-4 w-4" /> : null}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-[17px] font-semibold tracking-tight">{title}</h2>
                {conversation?.isAnnouncementOnly && (
                  <span className="rounded-md bg-brand-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
                    Broadcast
                  </span>
                )}
                {conversation?.disappearingTimerSec > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    <Clock className="h-2.5 w-2.5" /> {formatTimerLabel(conversation.disappearingTimerSec)}
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                {typing ? (
                  <span className="font-semibold text-brand-600 dark:text-brand-400">
                    {typing.mode === 'recording' ? 'recording voice memo…' : `${isGroup ? `${typing.userName} is ` : ''}writing…`}
                  </span>
                ) : isPending ? (
                  `@${peer.username} · Creates dialogue on first message`
                ) : isSelf ? (
                  'Personal notebook & saved drafts'
                ) : isGroup ? (
                  `${conversation.participants.length} participants`
                ) : isOnline ? (
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">Active now</span>
                ) : peer?.phoneHidden ? (
                  `@${peer.username} · Number hidden`
                ) : (
                  `@${peer?.username || 'user'}`
                )}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-paper-line bg-paper-bg/70 p-1 dark:border-paper-darkLine dark:bg-paper-darkSoft">
          {!isSelf && (peer || isGroup) && (
            <>
              <button
                onClick={() =>
                  startCall({
                    peer: isGroup ? null : peer,
                    callType: 'audio',
                    isGroup,
                    conversationId: conversation?._id,
                    targetUserIds: isGroup ? conversation.participants.filter((id) => id !== user._id) : [peer._id],
                  })
                }
                className="rounded-xl p-2 text-stone-600 transition hover:bg-[#FCF9F4] hover:text-brand-600 dark:text-stone-300 dark:hover:bg-[#181614]"
                title="Voice call"
              >
                <Phone className="h-[17px] w-[17px]" />
              </button>
              <button
                onClick={() =>
                  startCall({
                    peer: isGroup ? null : peer,
                    callType: 'video',
                    isGroup,
                    conversationId: conversation?._id,
                    targetUserIds: isGroup ? conversation.participants.filter((id) => id !== user._id) : [peer._id],
                  })
                }
                className="rounded-xl p-2 text-stone-600 transition hover:bg-[#FCF9F4] hover:text-brand-600 dark:text-stone-300 dark:hover:bg-[#181614]"
                title="Video call"
              >
                <Video className="h-[17px] w-[17px]" />
              </button>
            </>
          )}
          <button
            onClick={() => { setSearchOpen((v) => !v); setSearchQuery(''); }}
            className={`rounded-xl p-2 transition ${searchOpen ? 'bg-brand-600 text-white' : 'text-stone-600 hover:bg-[#FCF9F4] dark:text-stone-300 dark:hover:bg-[#181614]'}`}
            title="Search dialogue"
          >
            <Search className="h-[17px] w-[17px]" />
          </button>
          {conversation && (
            <button
              onClick={() => setInfoOpen((v) => !v)}
              className={`rounded-xl p-2 transition ${infoOpen ? 'bg-[#1D1916] text-white dark:bg-brand-600' : 'text-stone-600 hover:bg-[#FCF9F4] dark:text-stone-300 dark:hover:bg-[#181614]'}`}
              title="Dialogue details"
            >
              <Info className="h-[17px] w-[17px]" />
            </button>
          )}
        </div>
      </header>

      {/* Search Strip */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-paper-line bg-paper-bg/70 px-5 py-2 dark:border-paper-darkLine dark:bg-paper-darkSoft">
          <Search className="h-4 w-4 text-stone-400" />
          <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search entries in this dialogue…" className="flex-1 bg-transparent text-xs outline-none" />
          <span className="font-mono text-[10px] text-stone-400">{searchQuery ? `${filteredMsgs.length} match` : ''}</span>
          <button onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="rounded p-1 text-stone-400 hover:bg-paper-soft"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Pinned Strip */}
      {pinnedMsg && !searchOpen && (
        <button
          onClick={() => jumpToMessage(pinnedMsg._id)}
          className="flex items-center gap-2 border-b border-paper-line bg-brand-50/70 px-5 py-2 text-left text-xs transition hover:bg-brand-100/60 dark:border-paper-darkLine dark:bg-brand-600/10"
        >
          <Pin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
          <span className="font-mono text-[10px] font-bold uppercase text-brand-700 dark:text-brand-300">Pinned</span>
          <span className="truncate text-stone-600 dark:text-stone-300">{pinnedMsg.text || pinnedMsg.kind}</span>
        </button>
      )}

      {/* Unknown-Sender Banner */}
      {conversation?.inUnknownInbox && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/70 bg-amber-50 px-5 py-2.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span><strong>Unknown sender</strong> — outside your synced contacts.</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={acceptUnknown} className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-1 font-semibold text-white hover:bg-brand-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
            </button>
            <button onClick={blockPeer} className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1 font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
              <Ban className="h-3.5 w-3.5" /> Block
            </button>
            <button onClick={reportPeer} className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700">
              <Flag className="h-3.5 w-3.5" /> Report
            </button>
          </div>
        </div>
      )}

      {/* Ruled Studio Dialogue Stream */}
      <div className="dialogue-paper flex-1 overflow-y-auto py-4">
        {isPending ? (
          <div className="mx-auto mt-10 max-w-sm rounded-3xl border border-paper-line bg-[#FCF9F4] p-7 text-center shadow-folio dark:border-paper-darkLine dark:bg-[#1E1B18]">
            <Avatar name={pendingPeer.name} color={pendingPeer.avatarColor} size={60} />
            <h3 className="mt-3 font-display text-xl font-semibold">{pendingPeer.name}</h3>
            <p className="font-mono text-xs text-stone-500">@{pendingPeer.username}</p>
            <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              Send your first note to open this private dialogue — no friend request or saved phone number needed.
            </p>
          </div>
        ) : filteredMsgs.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-stone-400">
            {searchQuery ? 'No entries match your search.' : 'Blank page — begin the dialogue below.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredMsgs.map((msg, idx) => {
              const prev = filteredMsgs[idx - 1];
              const sender = participantMap.get(msg.senderId);
              const showSender = Boolean(isGroup && (!prev || prev.senderId !== msg.senderId));
              return (
                <MessageBubble
                  key={msg._id}
                  msg={msg}
                  conversation={conversation}
                  allMessages={messages}
                  senderName={sender?.name || 'Member'}
                  senderColor={sender?.avatarColor}
                  showSender={showSender}
                  highlighted={highlightedId === msg._id}
                  onReply={(m) => { setEditingMsg(null); setReplyTo(m); }}
                  onEdit={(m) => { setReplyTo(null); setEditingMsg(m); }}
                  onJumpTo={jumpToMessage}
                  onAction={handleAction}
                />
              );
            })}
            {typing && (
              <div className="flex items-center gap-2 px-7 pt-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-paper-line bg-white px-3.5 py-2.5 shadow-soft dark:border-paper-darkLine dark:bg-[#1E1C19]">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Floating Capsule Composer */}
      <div className="dialogue-paper pb-16 md:pb-0">
        <Composer
          conversation={conversation}
          replyTo={replyTo}
          editingMsg={editingMsg}
          onCancelReply={() => setReplyTo(null)}
          onCancelEdit={() => setEditingMsg(null)}
          disabledReason={
            conversation?.isBlockedPeer
              ? 'You blocked this user. Unblock them in Dialogue Details to send messages.'
              : !canPost
                ? 'Only community admins and moderators can post in this announcement group.'
                : null
          }
        />
      </div>
    </div>
  );
}
