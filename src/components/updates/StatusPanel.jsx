import React, { useRef, useState } from 'react';
import {
  BellOff,
  Bell,
  ChevronDown,
  ChevronRight,
  Eye,
  Image,
  Plus,
  Send,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime } from '../../utils/format.js';
import { QUICK_REACTIONS } from '../../utils/stickers.js';

const BG_THEMES = ['#C2410C', '#3730A3', '#7C2D12', '#B45309', '#9F1239', '#1C1917'];

export function StatusPanel() {
  const { user, statuses, contacts, refreshStatuses, sendMessage, toast } = useApp();
  const [composerOpen, setComposerOpen] = useState(false);
  const [mode, setMode] = useState('text'); // 'text' | 'photo' | 'video'
  const [text, setText] = useState('');
  const [bgColor, setBgColor] = useState(BG_THEMES[0]);
  const [visibility, setVisibility] = useState(user?.privacy?.statusVisibilityDefault || 'contacts');
  const [exceptIds, setExceptIds] = useState([]);
  const [onlyIds, setOnlyIds] = useState([]);
  const [mediaUrl, setMediaUrl] = useState(null);
  const [mutedExpanded, setMutedExpanded] = useState(false);

  // Story viewer state
  const [viewer, setViewer] = useState(null); // { ownerName, ownerColor, ownerId, isMine, items, index }
  const [replyText, setReplyText] = useState('');
  const fileRef = useRef(null);

  const openViewer = async (group, isMine = false) => {
    const items = isMine ? statuses.myStatuses : group.items;
    if (!items?.length) return;
    setViewer({
      ownerId: isMine ? user._id : group.user._id,
      ownerName: isMine ? 'My Status' : group.user.name,
      ownerColor: isMine ? user.avatarColor : group.user.avatarColor,
      isMine,
      items,
      index: 0,
    });
    if (!isMine) {
      await api(`/api/updates/statuses/${items[0]._id}/view`, { method: 'POST' }).catch(() => {});
      refreshStatuses();
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const up = await api('/api/messages/upload', { method: 'POST', body: fd, isFormData: true });
      setMediaUrl(up.url);
      setMode(up.kind === 'video' ? 'video' : 'photo');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const publishStatus = async (e) => {
    e.preventDefault();
    try {
      await api('/api/updates/statuses', {
        method: 'POST',
        body: {
          type: mode,
          text,
          mediaUrl,
          bgColor,
          visibility,
          exceptUserIds: exceptIds,
          onlyUserIds: onlyIds,
        },
      });
      setComposerOpen(false);
      setText('');
      setMediaUrl(null);
      setMode('text');
      await refreshStatuses();
      toast('Status posted — expires automatically in 24h', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const toggleMute = async (targetUserId, e) => {
    e.stopPropagation();
    await api(`/api/updates/statuses/mute/${targetUserId}`, { method: 'POST' });
    await refreshStatuses();
    toast('Status mute setting updated', 'info');
  };

  const reactToStatus = async (emoji) => {
    const curr = viewer.items[viewer.index];
    await api(`/api/updates/statuses/${curr._id}/react`, { method: 'POST', body: { emoji } });
    toast(`Reacted ${emoji}`, 'success');
    refreshStatuses();
  };

  const replyToStatus = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || viewer.isMine) return;
    const curr = viewer.items[viewer.index];
    try {
      await sendMessage({
        recipientUserId: viewer.ownerId,
        kind: 'status_reply',
        text: replyText.trim(),
        statusReplyRef: { statusId: curr._id, text: curr.text || curr.type },
      });
      setReplyText('');
      toast('Reply sent to private chat', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const deleteMyStatus = async (id) => {
    await api(`/api/updates/statuses/${id}`, { method: 'DELETE' });
    setViewer(null);
    await refreshStatuses();
    toast('Status deleted', 'info');
  };

  const currItem = viewer ? viewer.items[viewer.index] : null;

  return (
    <div className="mx-auto h-full max-w-4xl overflow-y-auto p-5 md:p-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Status List */}
        <div className="space-y-5 lg:col-span-7">
          {/* My Status */}
          <div className="flex items-center justify-between rounded-2xl border border-paper-line/80 bg-white p-4 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
            <button
              onClick={() => (statuses.myStatuses?.length ? openViewer(null, true) : setComposerOpen(true))}
              className="flex flex-1 items-center gap-3 text-left"
            >
              <div className="relative">
                <Avatar
                  name={user?.name}
                  color={user?.avatarColor}
                  size={48}
                  ring={statuses.myStatuses?.length ? 'unread' : null}
                />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-white dark:ring-[#1C1916]">
                  <Plus className="h-3 w-3" />
                </span>
              </div>
              <div>
                <div className="text-sm font-bold">My Status</div>
                <div className="text-xs text-slate-500">
                  {statuses.myStatuses?.length
                    ? `${statuses.myStatuses.length} active · expires in 24h`
                    : 'Share a text, photo, or video update'}
                </div>
              </div>
            </button>
            <div className="flex gap-1.5">
              <button
                onClick={() => { setMode('text'); setComposerOpen(true); }}
                className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-600/20 dark:text-brand-300"
              >
                <Type className="inline h-3.5 w-3.5 mr-1" /> Post
              </button>
            </div>
          </div>

          {/* Recent Updates */}
          <div>
            <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Recent Updates ({statuses.recent?.length || 0})
            </h3>
            {(!statuses.recent || statuses.recent.length === 0) ? (
              <p className="rounded-2xl border border-dashed border-paper-line p-6 text-center text-xs text-slate-400 dark:border-paper-darkLine">
                All caught up! No unviewed status updates.
              </p>
            ) : (
              <div className="space-y-2">
                {statuses.recent.map((g) => (
                  <div
                    key={g.user._id}
                    onClick={() => openViewer(g)}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-paper-line/70 bg-white p-3 transition hover:border-brand-500/40 dark:border-paper-darkLine dark:bg-[#1C1916]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={g.user.name} color={g.user.avatarColor} size={46} ring="unread" />
                      <div>
                        <div className="text-sm font-bold">{g.user.name}</div>
                        <div className="text-xs text-slate-500">{formatRelativeTime(g.latestAt)} · {g.items.length} update{g.items.length > 1 ? 's' : ''}</div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => toggleMute(g.user._id, e)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      title="Mute status"
                    >
                      <BellOff className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Viewed Updates */}
          {statuses.viewed?.length > 0 && (
            <div>
              <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">Viewed Updates</h3>
              <div className="space-y-2">
                {statuses.viewed.map((g) => (
                  <div
                    key={g.user._id}
                    onClick={() => openViewer(g)}
                    className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/80 p-3 opacity-85 transition hover:opacity-100 dark:bg-[#1C1916]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={g.user.name} color={g.user.avatarColor} size={44} ring="muted" />
                      <div>
                        <div className="text-sm font-semibold">{g.user.name}</div>
                        <div className="text-xs text-slate-500">{formatRelativeTime(g.latestAt)}</div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => toggleMute(g.user._id, e)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Mute status"
                    >
                      <BellOff className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Muted Updates */}
          {statuses.muted?.length > 0 && (
            <div>
              <button
                onClick={() => setMutedExpanded((v) => !v)}
                className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600"
              >
                {mutedExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                Muted Updates ({statuses.muted.length})
              </button>
              {mutedExpanded && (
                <div className="space-y-2">
                  {statuses.muted.map((g) => (
                    <div
                      key={g.user._id}
                      onClick={() => openViewer(g)}
                      className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/60 p-3 opacity-70 hover:opacity-100 dark:bg-[#1C1916]"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={g.user.name} color={g.user.avatarColor} size={42} />
                        <div>
                          <div className="text-sm font-semibold">{g.user.name}</div>
                          <div className="text-xs text-slate-500">Muted · {formatRelativeTime(g.latestAt)}</div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => toggleMute(g.user._id, e)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-paper-darkSoft dark:text-slate-300"
                      >
                        <Bell className="h-3 w-3" /> Unmute
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Info Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
            <h3 className="text-sm font-bold">Ephemeral & Private</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Status updates automatically disappear after 24 hours. Unlike public social media feeds, only the contacts or custom audience you select can see them.
            </p>
            <div className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-paper-darkSoft/60">
                <span>Default Visibility</span>
                <span className="font-semibold capitalize text-brand-700 dark:text-brand-300">
                  {(user?.privacy?.statusVisibilityDefault || 'contacts').replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-paper-darkSoft/60">
                <span>Auto-Expiration</span>
                <span className="font-semibold">24 hours</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Status Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setComposerOpen(false)}>
          <form onSubmit={publishStatus} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New Status Update</h3>
              <button type="button" onClick={() => setComposerOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} />
            <div className="flex gap-2">
              <button type="button" onClick={() => { setMode('text'); setMediaUrl(null); }} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${mode === 'text' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-paper-darkSoft'}`}>
                <Type className="inline h-3.5 w-3.5 mr-1" /> Text
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className={`flex-1 rounded-xl py-2 text-xs font-semibold ${mode !== 'text' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-paper-darkSoft'}`}>
                <Image className="inline h-3.5 w-3.5 mr-1" /> Photo / Video
              </button>
            </div>

            {mode === 'text' ? (
              <div className="rounded-2xl p-5" style={{ backgroundColor: bgColor }}>
                <textarea
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Share a quick thought (expires in 24h)…"
                  className="w-full resize-none bg-transparent text-center text-lg font-bold text-white placeholder:text-white/60 outline-none"
                  required
                />
                <div className="mt-3 flex justify-center gap-2">
                  {BG_THEMES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setBgColor(c)}
                      className={`h-6 w-6 rounded-full ring-2 ${bgColor === c ? 'ring-white scale-110' : 'ring-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {mediaUrl && (
                  mode === 'video'
                    ? <video src={mediaUrl} controls className="max-h-56 w-full rounded-2xl" />
                    : <img src={mediaUrl} alt="Status" className="max-h-56 w-full rounded-2xl object-cover" />
                )}
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Add a caption (optional)…"
                  className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Who can view this status?</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full rounded-xl border border-paper-line bg-slate-50 px-3 py-2 text-xs outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft"
              >
                <option value="everyone">Everyone</option>
                <option value="contacts">My contacts only</option>
                <option value="contacts_except">Contacts except…</option>
                <option value="only_share_with">Only share with…</option>
              </select>

              {(visibility === 'contacts_except' || visibility === 'only_share_with') && (
                <div className="mt-2 max-h-28 space-y-1 overflow-y-auto rounded-xl border border-paper-line p-2 dark:border-paper-darkLine">
                  {contacts.map((c) => {
                    const list = visibility === 'contacts_except' ? exceptIds : onlyIds;
                    const setter = visibility === 'contacts_except' ? setExceptIds : setOnlyIds;
                    return (
                      <label key={c.contactUserId} className="flex items-center justify-between text-xs">
                        <span>{c.user?.name}</span>
                        <input
                          type="checkbox"
                          checked={list.includes(c.contactUserId)}
                          onChange={() => setter((arr) => (arr.includes(c.contactUserId) ? arr.filter((x) => x !== c.contactUserId) : [...arr, c.contactUserId]))}
                          className="accent-[#C2410C]"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              Publish Status (24h)
            </button>
          </form>
        </div>
      )}

      {/* Fullscreen Status Viewer */}
      {viewer && currItem && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/95 p-4 text-white backdrop-blur-md">
          <div className="w-full max-w-md space-y-4">
            {/* Progress bars */}
            <div className="flex gap-1">
              {viewer.items.map((it, i) => (
                <div key={it._id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <div className={`h-full bg-white transition-all ${i <= viewer.index ? 'w-full' : 'w-0'}`} />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar name={viewer.ownerName} color={viewer.ownerColor} size={36} />
                <div>
                  <div className="text-sm font-bold">{viewer.ownerName}</div>
                  <div className="text-[11px] text-white/60">{formatRelativeTime(currItem.createdAt)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {viewer.isMine && (
                  <button onClick={() => deleteMyStatus(currItem._id)} className="rounded-full bg-white/10 p-2 hover:bg-rose-500/40" title="Delete status">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => setViewer(null)} className="rounded-full bg-white/10 p-2 hover:bg-white/20">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div
              onClick={() => {
                if (viewer.index + 1 < viewer.items.length) {
                  setViewer((v) => ({ ...v, index: v.index + 1 }));
                } else {
                  setViewer(null);
                }
              }}
              className="flex min-h-[380px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl p-8 text-center shadow-2xl"
              style={{ backgroundColor: currItem.type === 'text' ? currItem.bgColor : '#0F172A' }}
            >
              {currItem.type === 'photo' && currItem.mediaUrl && (
                <img src={currItem.mediaUrl} alt="" className="max-h-72 rounded-2xl object-contain" />
              )}
              {currItem.type === 'video' && currItem.mediaUrl && (
                <video src={currItem.mediaUrl} controls autoPlay className="max-h-72 rounded-2xl" onClick={(e) => e.stopPropagation()} />
              )}
              {currItem.text && (
                <p className={`mt-3 text-xl font-bold leading-relaxed ${currItem.fontStyle === 'mono' ? 'font-mono' : currItem.fontStyle === 'serif' ? 'font-serif' : ''}`}>
                  {currItem.text}
                </p>
              )}
            </div>

            {/* Footer: viewer count OR reaction + reply */}
            {viewer.isMine ? (
              <div className="rounded-2xl bg-white/10 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Eye className="h-4 w-4 text-brand-300" /> {currItem.viewCount || 0} view{(currItem.viewCount || 0) === 1 ? '' : 's'}
                </div>
                {currItem.views?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {currItem.views.map((v, i) => (
                      <span key={i} className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px]">
                        {v.user?.name || 'Contact'}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex justify-center gap-2">
                  {QUICK_REACTIONS.map((em) => (
                    <button key={em} onClick={() => reactToStatus(em)} className="rounded-full bg-white/10 px-3 py-1.5 text-lg transition hover:scale-110 hover:bg-white/20">
                      {em}
                    </button>
                  ))}
                </div>
                <form onSubmit={replyToStatus} className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply privately to this status…"
                    className="flex-1 rounded-full bg-white/15 px-4 py-2 text-xs text-white placeholder:text-white/60 outline-none ring-1 ring-white/20 focus:ring-brand-400"
                  />
                  <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
