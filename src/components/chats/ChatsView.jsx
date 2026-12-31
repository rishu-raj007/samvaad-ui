import React, { useMemo, useState } from 'react';
import {
  Archive,
  BellOff,
  Bookmark,
  Clock,
  Lock,
  Megaphone,
  MessageSquarePlus,
  Pin,
  Radio,
  Search,
  ShieldAlert,
  Star,
  UserPlus,
  Users,
  Send,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { ChatWindow } from './ChatWindow.jsx';
import { ChatInfoDrawer } from './ChatInfoDrawer.jsx';
import {
  BroadcastModal,
  ContactSyncModal,
  ForwardModal,
  LockedPinModal,
  NewChatSearchModal,
  NewGroupModal,
} from './NewChatModals.jsx';
import { formatListTime } from '../../utils/format.js';

export function ChatsView() {
  const {
    conversations,
    activeConvId,
    setActiveConvId,
    pendingPeer,
    onlineIds,
    broadcastLists,
    unknownInboxCount,
    lockedUnlocked,
    setLockedUnlocked,
    infoOpen,
    openConversation,
    refreshConversations,
    toast,
  } = useApp();

  const [filter, setFilter] = useState('all'); // 'all'|'unread'|'groups'|'archived'|'locked'|'unknown'|'broadcasts'
  const [search, setSearch] = useState('');
  const [globalResults, setGlobalResults] = useState([]);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [starredOpen, setStarredOpen] = useState(false);
  const [starredMsgs, setStarredMsgs] = useState([]);
  const [quickSendList, setQuickSendList] = useState(null);
  const [quickSendText, setQuickSendText] = useState('');

  const activeConv = useMemo(
    () => conversations.find((c) => c._id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const visibleConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (filter === 'unknown') return c.inUnknownInbox;
      if (filter === 'archived') return c.prefs?.archived && !c.inUnknownInbox;
      if (filter === 'locked') return c.prefs?.locked;
      if (filter === 'unread') return !c.prefs?.archived && !c.inUnknownInbox && (c.unreadCount || 0) > 0;
      if (filter === 'groups') return !c.inUnknownInbox && (c.type === 'group' || c.type === 'announcement');
      if (c.inUnknownInbox || c.prefs?.archived || c.prefs?.locked) return false;
      return true;
    }).filter((c) => {
      if (!q) return true;
      return (
        (c.displayTitle || '').toLowerCase().includes(q) ||
        (c.displaySubtitle || '').toLowerCase().includes(q) ||
        (c.lastMessagePreview || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, filter, search]);

  const handleSearchChange = async (val) => {
    setSearch(val);
    if (val.trim().length >= 3) {
      try {
        const res = await api(`/api/chats/search/messages?q=${encodeURIComponent(val.trim())}`);
        setGlobalResults(res.results || []);
      } catch {
        setGlobalResults([]);
      }
    } else {
      setGlobalResults([]);
    }
  };

  const openStarred = async () => {
    setStarredOpen(true);
    try {
      const res = await api('/api/chats/starred/all');
      setStarredMsgs(res.messages || []);
    } catch {}
  };

  const selectFilter = (id) => {
    if (id === 'locked' && !lockedUnlocked) {
      setPinOpen(true);
      return;
    }
    setFilter(id);
  };

  const handleBroadcastSend = async (e) => {
    e.preventDefault();
    if (!quickSendList || !quickSendText.trim()) return;
    try {
      const res = await api(`/api/chats/broadcasts/${quickSendList._id}/send`, {
        method: 'POST',
        body: { text: quickSendText.trim() },
      });
      toast(`Broadcast delivered to ${res.deliveredCount} chats`, 'success');
      setQuickSendList(null);
      setQuickSendText('');
      await refreshConversations();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const mobileShowingChat = Boolean(activeConv || pendingPeer);

  const archivedCount = conversations.filter((c) => c.prefs?.archived && !c.inUnknownInbox).length;
  const lockedCount = conversations.filter((c) => c.prefs?.locked).length;

  return (
    <div className="flex h-full min-w-0 flex-1 overflow-hidden">
      {/* Left Conversation List Pane */}
      <section
        className={`flex h-full w-full shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800/90 dark:bg-[#131A22] md:w-[340px] lg:w-[368px] ${
          mobileShowingChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Chats</h1>
            <p className="text-[11px] text-slate-400">Direct, private & zero friend requests</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={openStarred}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-400 dark:hover:bg-slate-800"
              title="Starred messages"
            >
              <Star className="h-[18px] w-[18px]" />
            </button>
            <button
              onClick={() => setSyncOpen(true)}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
              title="Sync contacts & invite"
            >
              <UserPlus className="h-[18px] w-[18px]" />
            </button>
            <button
              onClick={() => setGroupOpen(true)}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800"
              title="New group"
            >
              <Users className="h-[18px] w-[18px]" />
            </button>
            <button
              onClick={() => setNewChatOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft transition hover:bg-brand-700"
              title="New direct chat by phone or @username"
            >
              <MessageSquarePlus className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#F5F4EF] px-3 py-2 dark:border-slate-700/80 dark:bg-[#0E141B]">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search chats or messages…"
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'groups', label: 'Groups' },
            { id: 'unknown', label: `Requests${unknownInboxCount ? ` (${unknownInboxCount})` : ''}` },
            { id: 'broadcasts', label: 'Broadcasts' },
            { id: 'archived', label: `Archived${archivedCount ? ` (${archivedCount})` : ''}` },
            { id: 'locked', label: `Locked${lockedCount ? ` (${lockedCount})` : ''}` },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => selectFilter(chip.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                filter === chip.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto px-2 pb-20 md:pb-4">
          {filter === 'broadcasts' ? (
            <div className="space-y-2 p-2">
              <button
                onClick={() => setBroadcastOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-500/50 bg-brand-50/50 py-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:bg-teal-950/30 dark:text-teal-300"
              >
                <Radio className="h-4 w-4" /> New Broadcast List
              </button>
              {broadcastLists.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No broadcast lists yet.</p>
              ) : (
                broadcastLists.map((bl) => (
                  <div
                    key={bl._id}
                    className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3 dark:border-slate-800 dark:bg-[#1A232E]"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold">{bl.name}</div>
                        <div className="text-[11px] text-slate-500">{bl.recipientIds.length} recipients · sends individually</div>
                      </div>
                      <button
                        onClick={() => setQuickSendList(bl)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-700"
                      >
                        <Send className="h-3 w-3" /> Send
                      </button>
                    </div>
                    {bl.lastPreview && <p className="mt-2 truncate text-[11px] text-slate-500">{bl.lastPreview}</p>}
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              {filter === 'unknown' && (
                <div className="mx-2 mb-2 flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>First messages from unknown senders arrive here safely. Accept, block, or report — no friend requests needed.</span>
                </div>
              )}

              {visibleConvs.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                    {filter === 'archived' ? <Archive className="h-5 w-5" /> : filter === 'locked' ? <Lock className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                  </div>
                  <p className="text-xs font-medium text-slate-500">No conversations in this view.</p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {visibleConvs.map((c) => {
                    const selected = activeConvId === c._id && !pendingPeer;
                    const peerOnline = c.peerUser ? onlineIds.has(c.peerUser._id) || c.peerUser.online : false;
                    return (
                      <button
                        key={c._id}
                        onClick={() => openConversation(c._id)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                          selected
                            ? 'bg-brand-50 ring-1 ring-brand-500/20 dark:bg-teal-950/40 dark:ring-teal-500/30'
                            : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <Avatar
                          name={c.displayTitle}
                          color={c.displayAvatarColor}
                          url={c.peerUser?.avatarUrl}
                          size={44}
                          online={Boolean(peerOnline && c.type === 'direct')}
                          icon={
                            c.type === 'self' ? <Bookmark className="h-4 w-4" /> :
                            c.isAnnouncementOnly ? <Megaphone className="h-4 w-4" /> : null
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1 truncate text-[13.5px] font-bold">
                              <span className="truncate">{c.displayTitle}</span>
                              {c.prefs?.muted && <BellOff className="h-3 w-3 shrink-0 text-slate-400" />}
                              {c.disappearingTimerSec > 0 && <Clock className="h-3 w-3 shrink-0 text-amber-500" />}
                            </span>
                            <span className={`shrink-0 text-[10px] tabular-nums ${c.unreadCount > 0 ? 'font-bold text-brand-600 dark:text-teal-300' : 'text-slate-400'}`}>
                              {formatListTime(c.lastMessageAt)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {c.prefs?.draft ? (
                                <><span className="font-semibold text-rose-500">Draft: </span>{c.prefs.draft}</>
                              ) : (
                                c.lastMessagePreview || c.displaySubtitle
                              )}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {c.prefs?.pinned && <Pin className="h-3 w-3 text-slate-400" />}
                              {c.unreadCount > 0 && (
                                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                                  {c.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Global message search results */}
              {globalResults.length > 0 && search.trim().length >= 3 && (
                <div className="mt-4 border-t border-slate-100 px-2 pt-3 dark:border-slate-800">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Matching Messages</div>
                  {globalResults.slice(0, 8).map((m) => (
                    <button
                      key={m._id}
                      onClick={() => openConversation(m.conversationId)}
                      className="mb-1 block w-full rounded-xl bg-slate-50 p-2 text-left text-xs hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-800"
                    >
                      <div className="font-semibold text-brand-700 dark:text-teal-300">{m.conversationTitle}</div>
                      <div className="truncate text-slate-600 dark:text-slate-300">{m.text || m.poll?.question}</div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Main Chat Window */}
      <div className={`min-w-0 flex-1 ${mobileShowingChat ? 'flex' : 'hidden md:flex'}`}>
        <ChatWindow
          conversation={activeConv}
          onBackMobile={() => setActiveConvId(null)}
        />
      </div>

      {/* Right Info Drawer */}
      {infoOpen && activeConv && <ChatInfoDrawer conversation={activeConv} />}

      {/* Modals */}
      {newChatOpen && <NewChatSearchModal onClose={() => setNewChatOpen(false)} />}
      {syncOpen && <ContactSyncModal onClose={() => setSyncOpen(false)} />}
      {groupOpen && <NewGroupModal onClose={() => setGroupOpen(false)} />}
      {broadcastOpen && <BroadcastModal onClose={() => setBroadcastOpen(false)} />}
      {pinOpen && (
        <LockedPinModal
          onClose={() => setPinOpen(false)}
          onUnlocked={() => {
            setLockedUnlocked(true);
            setPinOpen(false);
            setFilter('locked');
          }}
        />
      )}
      <ForwardModal />

      {/* Broadcast quick-send modal */}
      {quickSendList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setQuickSendList(null)}>
          <form onSubmit={handleBroadcastSend} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#141B23]">
            <h3 className="text-base font-bold">Broadcast to “{quickSendList.name}”</h3>
            <p className="text-xs text-slate-500">Delivered privately as individual 1:1 messages to {quickSendList.recipientIds.length} recipients.</p>
            <textarea
              rows={3}
              autoFocus
              value={quickSendText}
              onChange={(e) => setQuickSendText(e.target.value)}
              placeholder="Write your announcement…"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setQuickSendList(null)} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500">Cancel</button>
              <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">Send Broadcast</button>
            </div>
          </form>
        </div>
      )}

      {/* Starred messages drawer modal */}
      {starredOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setStarredOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#141B23]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Starred Messages</h3>
              <button onClick={() => setStarredOpen(false)} className="text-xs font-semibold text-slate-400 hover:text-slate-700">Close</button>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {starredMsgs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No starred messages yet.</p>
              ) : (
                starredMsgs.map((m) => (
                  <button
                    key={m._id}
                    onClick={() => { setStarredOpen(false); openConversation(m.conversationId); }}
                    className="block w-full rounded-xl border border-slate-200 p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                  >
                    <p className="line-clamp-2 font-medium">{m.text || m.poll?.question || m.kind}</p>
                    <span className="mt-1 block text-[10px] text-slate-400">{formatListTime(m.createdAt)}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
