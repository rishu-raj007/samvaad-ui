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
  Send,
  ShieldAlert,
  Star,
  UserPlus,
  Users,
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

  const [filter, setFilter] = useState('all');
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

  // Quick Orbit strip: pinned + self + top direct threads
  const orbitConvs = useMemo(
    () =>
      conversations
        .filter((c) => !c.inUnknownInbox && !c.prefs?.locked && !c.prefs?.archived)
        .sort((a, b) => (b.prefs?.pinned ? 1 : 0) - (a.prefs?.pinned ? 1 : 0))
        .slice(0, 7),
    [conversations]
  );

  const visibleConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .filter((c) => {
        if (filter === 'unknown') return c.inUnknownInbox;
        if (filter === 'archived') return c.prefs?.archived && !c.inUnknownInbox;
        if (filter === 'locked') return c.prefs?.locked;
        if (filter === 'unread') return !c.prefs?.archived && !c.inUnknownInbox && (c.unreadCount || 0) > 0;
        if (filter === 'groups') return !c.inUnknownInbox && (c.type === 'group' || c.type === 'announcement');
        if (c.inUnknownInbox || c.prefs?.archived || c.prefs?.locked) return false;
        return true;
      })
      .filter((c) => {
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
    <div className="flex h-full min-w-0 flex-1 overflow-hidden md:gap-3">
      {/* Floating Thread Index Folio */}
      <section
        className={`folio-card flex h-full w-full shrink-0 flex-col overflow-hidden rounded-none md:w-[356px] md:rounded-[28px] lg:w-[382px] ${
          mobileShowingChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Editorial Header */}
        <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-5">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1D1916] dark:text-[#F4EEE4]">
              Dialogues
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">
              Private index · No requests
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={openStarred}
              className="rounded-xl p-2 text-stone-500 hover:bg-paper-soft hover:text-amber-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft"
              title="Starred notes"
            >
              <Star className="h-[17px] w-[17px]" />
            </button>
            <button
              onClick={() => setSyncOpen(true)}
              className="rounded-xl p-2 text-stone-500 hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft"
              title="Sync contacts & invite"
            >
              <UserPlus className="h-[17px] w-[17px]" />
            </button>
            <button
              onClick={() => setGroupOpen(true)}
              className="rounded-xl p-2 text-stone-500 hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft"
              title="New group"
            >
              <Users className="h-[17px] w-[17px]" />
            </button>
            <button
              onClick={() => setNewChatOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft transition hover:bg-brand-700"
              title="New direct chat by phone or @username"
            >
              <MessageSquarePlus className="h-[17px] w-[17px]" />
            </button>
          </div>
        </div>

        {/* Quick Orbit Strip — Distinctive horizontal monogram dock */}
        {orbitConvs.length > 0 && !search && (
          <div className="flex gap-2.5 overflow-x-auto px-5 pb-3 pt-1 no-scrollbar">
            {orbitConvs.map((c) => {
              const selected = activeConvId === c._id && !pendingPeer;
              const online = c.peerUser ? onlineIds.has(c.peerUser._id) || c.peerUser.online : false;
              return (
                <button
                  key={`orb-${c._id}`}
                  onClick={() => openConversation(c._id)}
                  className="group flex shrink-0 flex-col items-center gap-1"
                  title={c.displayTitle}
                >
                  <div
                    className={`rounded-[15px] p-0.5 transition ${
                      selected
                        ? 'ring-2 ring-brand-600 dark:ring-brand-400'
                        : 'ring-1 ring-transparent group-hover:ring-paper-line'
                    }`}
                  >
                    <Avatar
                      name={c.displayTitle}
                      color={c.displayAvatarColor}
                      size={40}
                      online={Boolean(online && c.type === 'direct')}
                      icon={
                        c.type === 'self' ? <Bookmark className="h-4 w-4" /> :
                        c.isAnnouncementOnly ? <Megaphone className="h-4 w-4" /> : null
                      }
                    />
                  </div>
                  <span className="max-w-[52px] truncate text-[10px] font-medium text-stone-500 dark:text-stone-400">
                    {c.type === 'self' ? 'Notes' : (c.displayTitle || '').split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search Input */}
        <div className="px-4 pb-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-paper-line bg-paper-bg/75 px-3.5 py-2 dark:border-paper-darkLine dark:bg-paper-darkSoft">
            <Search className="h-4 w-4 text-stone-400" />
            <input
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search dialogues, @handles, notes…"
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-stone-400"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'groups', label: 'Groups' },
            { id: 'unknown', label: `Inbox${unknownInboxCount ? ` · ${unknownInboxCount}` : ''}` },
            { id: 'broadcasts', label: 'Broadcasts' },
            { id: 'archived', label: `Archived${archivedCount ? ` · ${archivedCount}` : ''}` },
            { id: 'locked', label: `Vault${lockedCount ? ` · ${lockedCount}` : ''}` },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => selectFilter(chip.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                filter === chip.id
                  ? 'bg-[#1D1916] text-[#FCF9F4] dark:bg-brand-600 dark:text-white'
                  : 'bg-paper-soft/75 text-stone-600 hover:bg-paper-soft dark:bg-paper-darkSoft dark:text-stone-300'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Thread Cards */}
        <div className="flex-1 overflow-y-auto px-3 pb-24 md:pb-4">
          {filter === 'broadcasts' ? (
            <div className="space-y-2 p-1">
              <button
                onClick={() => setBroadcastOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-500/60 bg-brand-50/70 py-3 text-xs font-semibold text-brand-700 hover:bg-brand-100/60 dark:bg-brand-600/10 dark:text-brand-300"
              >
                <Radio className="h-4 w-4" /> New Broadcast List
              </button>
              {broadcastLists.length === 0 ? (
                <p className="py-8 text-center text-xs text-stone-400">No broadcast lists yet.</p>
              ) : (
                broadcastLists.map((bl) => (
                  <div
                    key={bl._id}
                    className="rounded-2xl border border-paper-line bg-paper-bg/60 p-3.5 dark:border-paper-darkLine dark:bg-paper-darkSoft"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold">{bl.name}</div>
                        <div className="font-mono text-[10px] text-stone-500">{bl.recipientIds.length} recipients · private fan-out</div>
                      </div>
                      <button
                        onClick={() => setQuickSendList(bl)}
                        className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-700"
                      >
                        <Send className="h-3 w-3" /> Send
                      </button>
                    </div>
                    {bl.lastPreview && <p className="mt-2 truncate text-[11px] text-stone-500">{bl.lastPreview}</p>}
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              {filter === 'unknown' && (
                <div className="mx-1 mb-2 flex items-start gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/80 p-3 text-[11px] text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>First messages from unknown senders wait quietly here — accept, block, or report without friend requests.</span>
                </div>
              )}

              {visibleConvs.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-soft text-stone-400 dark:bg-paper-darkSoft">
                    {filter === 'archived' ? <Archive className="h-5 w-5" /> : filter === 'locked' ? <Lock className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                  </div>
                  <p className="text-xs font-medium text-stone-500">Nothing in this shelf.</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {visibleConvs.map((c) => {
                    const selected = activeConvId === c._id && !pendingPeer;
                    const peerOnline = c.peerUser ? onlineIds.has(c.peerUser._id) || c.peerUser.online : false;
                    return (
                      <button
                        key={c._id}
                        onClick={() => openConversation(c._id)}
                        className={`relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2.5 text-left transition-all ${
                          selected
                            ? 'border-brand-500/40 bg-brand-50/80 shadow-sm dark:border-brand-500/40 dark:bg-brand-600/15'
                            : 'border-transparent hover:border-paper-line hover:bg-paper-bg/70 dark:hover:border-paper-darkLine dark:hover:bg-paper-darkSoft/70'
                        }`}
                      >
                        {selected && (
                          <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-brand-600 dark:bg-brand-400" />
                        )}
                        <Avatar
                          name={c.displayTitle}
                          color={c.displayAvatarColor}
                          url={c.peerUser?.avatarUrl}
                          size={42}
                          online={Boolean(peerOnline && c.type === 'direct')}
                          icon={
                            c.type === 'self' ? <Bookmark className="h-4 w-4" /> :
                            c.isAnnouncementOnly ? <Megaphone className="h-4 w-4" /> : null
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1 truncate text-[13.5px] font-semibold">
                              <span className="truncate">{c.displayTitle}</span>
                              {c.prefs?.muted && <BellOff className="h-3 w-3 shrink-0 text-stone-400" />}
                              {c.disappearingTimerSec > 0 && <Clock className="h-3 w-3 shrink-0 text-amber-600" />}
                            </span>
                            <span className={`shrink-0 font-mono text-[10px] tabular-nums ${c.unreadCount > 0 ? 'font-bold text-brand-600 dark:text-brand-400' : 'text-stone-400'}`}>
                              {formatListTime(c.lastMessageAt)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-xs text-stone-500 dark:text-stone-400">
                              {c.prefs?.draft ? (
                                <><span className="font-semibold text-brand-600">Draft: </span>{c.prefs.draft}</>
                              ) : (
                                c.lastMessagePreview || c.displaySubtitle
                              )}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {c.prefs?.pinned && <Pin className="h-3 w-3 text-stone-400" />}
                              {c.unreadCount > 0 && (
                                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-md bg-brand-600 px-1 font-mono text-[10px] font-bold text-white">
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

              {globalResults.length > 0 && search.trim().length >= 3 && (
                <div className="mt-4 border-t border-paper-line px-1 pt-3 dark:border-paper-darkLine">
                  <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-400">Matching Entries</div>
                  {globalResults.slice(0, 8).map((m) => (
                    <button
                      key={m._id}
                      onClick={() => openConversation(m.conversationId)}
                      className="mb-1.5 block w-full rounded-xl border border-paper-line bg-paper-bg/60 p-2.5 text-left text-xs hover:border-brand-400 dark:border-paper-darkLine dark:bg-paper-darkSoft"
                    >
                      <div className="font-semibold text-brand-700 dark:text-brand-300">{m.conversationTitle}</div>
                      <div className="truncate text-stone-600 dark:text-stone-300">{m.text || m.poll?.question}</div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Main Dialogue Desk Folio */}
      <div className={`min-w-0 flex-1 ${mobileShowingChat ? 'flex' : 'hidden md:flex'}`}>
        <ChatWindow conversation={activeConv} onBackMobile={() => setActiveConvId(null)} />
      </div>

      {/* Right Context Folio */}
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

      {quickSendList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setQuickSendList(null)}>
          <form onSubmit={handleBroadcastSend} onClick={(e) => e.stopPropagation()} className="folio-card w-full max-w-md space-y-3 p-6">
            <h3 className="font-display text-lg font-semibold">Broadcast to “{quickSendList.name}”</h3>
            <p className="text-xs text-stone-500">Delivered privately as individual 1:1 notes to {quickSendList.recipientIds.length} recipients.</p>
            <textarea
              rows={3}
              autoFocus
              value={quickSendText}
              onChange={(e) => setQuickSendText(e.target.value)}
              placeholder="Write your announcement…"
              className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 p-3 text-sm outline-none focus:border-brand-600 dark:border-paper-darkLine dark:bg-paper-darkSoft"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setQuickSendList(null)} className="rounded-xl px-4 py-2 text-xs font-semibold text-stone-500">Cancel</button>
              <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">Send Broadcast</button>
            </div>
          </form>
        </div>
      )}

      {starredOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setStarredOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="folio-card w-full max-w-md p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><Star className="h-4 w-4 fill-amber-500 text-amber-500" /> Starred Notes</h3>
              <button onClick={() => setStarredOpen(false)} className="text-xs font-semibold text-stone-400 hover:text-stone-700">Close</button>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {starredMsgs.length === 0 ? (
                <p className="py-8 text-center text-xs text-stone-400">No starred notes yet.</p>
              ) : (
                starredMsgs.map((m) => (
                  <button
                    key={m._id}
                    onClick={() => { setStarredOpen(false); openConversation(m.conversationId); }}
                    className="block w-full rounded-2xl border border-paper-line bg-paper-bg/60 p-3 text-left text-xs hover:border-brand-400 dark:border-paper-darkLine dark:bg-paper-darkSoft"
                  >
                    <p className="line-clamp-2 font-medium">{m.text || m.poll?.question || m.kind}</p>
                    <span className="mt-1 block font-mono text-[10px] text-stone-400">{formatListTime(m.createdAt)}</span>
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
