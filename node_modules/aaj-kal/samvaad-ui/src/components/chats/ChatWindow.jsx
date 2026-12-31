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
      toast((res.message.starredBy || []).includes(user._id) ? 'Message starred' : 'Star removed', 'success');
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
      <div className="chat-canvas-bg hidden flex-1 flex-col items-center justify-center p-8 text-center md:flex">
        <div className="max-w-sm rounded-3xl border border-slate-200/80 bg-white/90 p-8 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-[#141B23]/90">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-teal-950/60 dark:text-teal-300">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold tracking-tight">Aaj-Kal Messaging</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Select a conversation or search by mobile number or <code className="font-mono">@username</code> to start chatting immediately — no friend requests required.
          </p>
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
    toast('Moved to main chats inbox', 'success');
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
    <div className="flex h-full min-w-0 flex-1 flex-col">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur dark:border-slate-800 dark:bg-[#131A22]/95 md:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onBackMobile}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => conversation && setInfoOpen((v) => !v)}
            className="flex min-w-0 items-center gap-3 text-left"
          >
            <Avatar
              name={title}
              color={color}
              url={peer?.avatarUrl}
              size={40}
              online={Boolean(peer && isOnline && !isSelf)}
              icon={conversation?.isAnnouncementOnly ? <Megaphone className="h-4 w-4" /> : null}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-bold">{title}</h2>
                {conversation?.isAnnouncementOnly && (
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-700 dark:bg-teal-900/50 dark:text-teal-300">
                    Announcements
                  </span>
                )}
                {conversation?.disappearingTimerSec > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <Clock className="h-2.5 w-2.5" /> {formatTimerLabel(conversation.disappearingTimerSec)}
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {typing ? (
                  <span className="font-semibold text-brand-600 dark:text-teal-300">
                    {typing.mode === 'recording' ? 'recording voice note…' : `${isGroup ? `${typing.userName} is ` : ''}typing…`}
                  </span>
                ) : isPending ? (
                  `@${peer.username} · Conversation starts on first message`
                ) : isSelf ? (
                  'Private space for notes & saved media'
                ) : isGroup ? (
                  `${conversation.participants.length} members`
                ) : isOnline ? (
                  <span className="text-emerald-600 dark:text-emerald-400">Online</span>
                ) : peer?.phoneHidden ? (
                  `@${peer.username} · Phone hidden`
                ) : (
                  `@${peer?.username || 'user'}`
                )}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1">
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
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
                title="Voice call"
              >
                <Phone className="h-[18px] w-[18px]" />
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
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
                title="Video call"
              >
                <Video className="h-[18px] w-[18px]" />
              </button>
            </>
          )}
          <button
            onClick={() => { setSearchOpen((v) => !v); setSearchQuery(''); }}
            className={`rounded-xl p-2 transition ${searchOpen ? 'bg-brand-50 text-brand-700 dark:bg-teal-900/40 dark:text-teal-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}
            title="Search in chat"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          {conversation && (
            <button
              onClick={() => setInfoOpen((v) => !v)}
              className={`rounded-xl p-2 transition ${infoOpen ? 'bg-brand-50 text-brand-700 dark:bg-teal-900/40 dark:text-teal-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}
              title="Chat details"
            >
              <Info className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </header>

      {/* In-chat Search Bar */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-white px-4 py-2 dark:border-slate-800 dark:bg-[#141B23]">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages in this chat…"
            className="flex-1 bg-transparent text-xs outline-none"
          />
          <span className="text-[11px] text-slate-400">{searchQuery ? `${filteredMsgs.length} found` : ''}</span>
          <button onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pinned Message Banner */}
      {pinnedMsg && !searchOpen && (
        <button
          onClick={() => jumpToMessage(pinnedMsg._id)}
          className="flex items-center gap-2 border-b border-slate-200/80 bg-brand-50/70 px-4 py-2 text-left text-xs transition hover:bg-brand-50 dark:border-slate-800 dark:bg-teal-950/30"
        >
          <Pin className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-teal-300" />
          <span className="font-semibold text-brand-700 dark:text-teal-300">Pinned:</span>
          <span className="truncate text-slate-600 dark:text-slate-300">{pinnedMsg.text || pinnedMsg.kind}</span>
        </button>
      )}

      {/* Unknown-Sender Inbox Action Banner */}
      {conversation?.inUnknownInbox && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50 px-4 py-2.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              <strong>Unknown sender</strong> — not in your synced contacts. No friend request required.
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={acceptUnknown} className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 font-semibold text-white hover:bg-brand-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
            </button>
            <button onClick={blockPeer} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <Ban className="h-3.5 w-3.5" /> Block
            </button>
            <button onClick={reportPeer} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700">
              <Flag className="h-3.5 w-3.5" /> Report
            </button>
          </div>
        </div>
      )}

      {/* Messages Canvas */}
      <div className="chat-canvas-bg flex-1 overflow-y-auto py-4">
        {isPending ? (
          <div className="mx-auto mt-10 max-w-sm rounded-3xl border border-slate-200/80 bg-white/95 p-6 text-center shadow-soft dark:border-slate-800 dark:bg-[#141B23]">
            <Avatar name={pendingPeer.name} color={pendingPeer.avatarColor} size={56} />
            <h3 className="mt-3 text-base font-bold">{pendingPeer.name}</h3>
            <p className="text-xs text-slate-500">@{pendingPeer.username}</p>
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No need to save their mobile number or send a friend request. This private chat will be created automatically when you send your first message.
            </p>
          </div>
        ) : filteredMsgs.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-xs text-slate-400">
            {searchQuery ? 'No messages match your search.' : 'No messages yet — say hello!'}
          </div>
        ) : (
          <div className="space-y-1">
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
              <div className="flex items-center gap-2 px-6 pt-2">
                <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-2.5 shadow-soft dark:border-slate-800 dark:bg-[#1A232E]">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-teal-400" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-teal-400" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-teal-400" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <Composer
        conversation={conversation}
        replyTo={replyTo}
        editingMsg={editingMsg}
        onCancelReply={() => setReplyTo(null)}
        onCancelEdit={() => setEditingMsg(null)}
        disabledReason={
          conversation?.isBlockedPeer
            ? 'You blocked this user. Unblock them in Chat Details to send messages.'
            : !canPost
              ? 'Only community admins and moderators can post in this announcement group.'
              : null
        }
      />
    </div>
  );
}
