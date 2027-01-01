import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Eye,
  Plus,
  QrCode,
  Radio,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime, getInviteUrl } from '../../utils/format.js';
import { QUICK_REACTIONS } from '../../utils/stickers.js';

const CATEGORIES = ['All', 'Product', 'Security', 'Design', 'Community', 'Updates'];

export function ChannelsPanel() {
  const { user, channels, refreshChannels, setQrModal, toast } = useApp();
  const [selectedId, setSelectedId] = useState(null);
  const [searchQ, setSearchQ] = useState('');
  const [category, setCategory] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);

  // Post composer
  const [postText, setPostText] = useState('');
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState(['', '']);

  // Create channel form
  const [newName, setNewName] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState('Updates');
  const [newVis, setNewVis] = useState('public');

  const allUnique = useMemo(() => {
    const map = new Map();
    for (const c of [...(channels.subscribed || []), ...(channels.discover || [])]) map.set(c._id, c);
    return Array.from(map.values());
  }, [channels]);

  const activeChannel = useMemo(
    () => allUnique.find((c) => c._id === selectedId) || channels.subscribed?.[0] || null,
    [allUnique, selectedId, channels.subscribed]
  );

  const toggleSubscribe = async (channelId) => {
    const res = await api(`/api/updates/channels/${channelId}/subscribe`, { method: 'POST' });
    await refreshChannels(searchQ, category);
    toast(res.channel.isSubscribed ? `Subscribed to ${res.channel.name}` : `Unsubscribed from ${res.channel.name}`, 'success');
  };

  const publishPost = async (e) => {
    e.preventDefault();
    if (!activeChannel || !postText.trim()) return;
    try {
      await api(`/api/updates/channels/${activeChannel._id}/posts`, {
        method: 'POST',
        body: { kind: 'text', text: postText.trim() },
      });
      setPostText('');
      await refreshChannels(searchQ, category);
      toast('Broadcast published to channel', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const publishPoll = async (e) => {
    e.preventDefault();
    const opts = pollOpts.map((o) => o.trim()).filter(Boolean);
    if (!pollQ.trim() || opts.length < 2) return toast('Enter question and 2+ options', 'error');
    await api(`/api/updates/channels/${activeChannel._id}/posts`, {
      method: 'POST',
      body: { kind: 'poll', text: pollQ.trim(), poll: { question: pollQ.trim(), options: opts, multiSelect: false } },
    });
    setPollOpen(false);
    setPollQ('');
    setPollOpts(['', '']);
    await refreshChannels(searchQ, category);
    toast('Poll posted to channel', 'success');
  };

  const reactPost = async (postId, emoji) => {
    await api(`/api/updates/channels/${activeChannel._id}/posts/${postId}/react`, { method: 'POST', body: { emoji } });
    await refreshChannels(searchQ, category);
  };

  const votePost = async (postId, optionId) => {
    await api(`/api/updates/channels/${activeChannel._id}/posts/${postId}/vote`, { method: 'POST', body: { optionId } });
    await refreshChannels(searchQ, category);
  };

  const createChannel = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/updates/channels', {
        method: 'POST',
        body: { name: newName, handle: newHandle, description: newDesc, category: newCat, visibility: newVis },
      });
      setCreateOpen(false);
      setNewName(''); setNewHandle(''); setNewDesc('');
      await refreshChannels(searchQ, category);
      setSelectedId(res.channel._id);
      toast('Broadcast channel created (separate from your profile)', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const openQr = (ch) => {
    const link = getInviteUrl('channel', ch.inviteToken);
    setQrModal({
      badge: `${ch.visibility === 'private' ? 'Private' : 'Public'} Channel QR`,
      title: ch.name,
      subtitle: `@${ch.handle} · ${ch.subscriberCount} subscribers`,
      value: link,
      link,
    });
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: Subscribed + Discover */}
      <aside className="flex h-full w-full shrink-0 flex-col border-r border-paper-line bg-[#FCF9F4] dark:border-paper-darkLine dark:bg-[#181614] md:w-[340px]">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h2 className="text-sm font-bold">Broadcast Channels</h2>
            <p className="text-[10px] text-slate-400">Separate from personal user profiles</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-700"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>

        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 rounded-xl border border-paper-line bg-[#F3EDE2] px-3 py-1.5 dark:border-paper-darkLine dark:bg-[#151311]">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                refreshChannels(e.target.value, category);
              }}
              placeholder="Discover public channels…"
              className="flex-1 bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto px-4 pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => { setCategory(cat); refreshChannels(searchQ, cat); }}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                category === cat ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-paper-darkSoft dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-6">
          <div className="mb-1.5 mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Subscribed ({channels.subscribed?.length || 0})
          </div>
          <div className="space-y-1">
            {(channels.subscribed || []).map((ch) => (
              <button
                key={ch._id}
                onClick={() => setSelectedId(ch._id)}
                className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                  activeChannel?._id === ch._id ? 'bg-brand-50 dark:bg-brand-600/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Avatar name={ch.name} color={ch.avatarColor} size={40} icon={<Radio className="h-4 w-4" />} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 truncate text-xs font-bold">
                    <span className="truncate">{ch.name}</span>
                    {ch.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {ch.subscriberCount} subscriber{ch.subscriberCount === 1 ? '' : 's'} · {ch.category}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mb-1.5 mt-5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Discover Channels
          </div>
          <div className="space-y-1.5">
            {(channels.discover || []).filter((d) => !d.isSubscribed).map((ch) => (
              <div
                key={ch._id}
                onClick={() => setSelectedId(ch._id)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-paper-line/70 p-2.5 hover:border-brand-500/40 dark:border-paper-darkLine"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={ch.name} color={ch.avatarColor} size={36} icon={<Radio className="h-3.5 w-3.5" />} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 truncate text-xs font-bold">
                      <span className="truncate">{ch.name}</span>
                      {ch.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">{ch.subscriberCount} subscribers</div>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSubscribe(ch._id); }}
                  className="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-600/20 dark:text-brand-300"
                >
                  Subscribe
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Right: Channel Feed */}
      <div className="hidden min-w-0 flex-1 flex-col md:flex">
        {!activeChannel ? (
          <div className="flex flex-1 items-center justify-center p-8 text-xs text-slate-400">
            Select or create a broadcast channel.
          </div>
        ) : (
          <>
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-paper-line bg-[#FCF9F4] px-5 dark:border-paper-darkLine dark:bg-[#181614]">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={activeChannel.name} color={activeChannel.avatarColor} size={40} icon={<Radio className="h-4 w-4" />} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-sm font-bold">{activeChannel.name}</h2>
                    {activeChannel.verified && <BadgeCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />}
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500 dark:bg-paper-darkSoft">
                      {activeChannel.visibility}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    @{activeChannel.handle} · {activeChannel.subscriberCount} subscribers · {activeChannel.role}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openQr(activeChannel)}
                  className="rounded-xl border border-paper-line p-2 text-slate-500 hover:bg-slate-50 dark:border-paper-darkLine dark:hover:bg-slate-800"
                  title="Channel QR & invite link"
                >
                  <QrCode className="h-4 w-4" />
                </button>
                <button
                  onClick={() => toggleSubscribe(activeChannel._id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeChannel.isSubscribed
                      ? 'border border-paper-line text-slate-600 hover:bg-slate-50 dark:border-paper-darkLine dark:text-slate-300'
                      : 'bg-brand-600 text-white hover:bg-brand-700'
                  }`}
                >
                  {activeChannel.isSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>
            </header>

            <div className="dialogue-paper flex-1 overflow-y-auto p-6">
              <div className="mx-auto max-w-2xl space-y-4">
                <div className="rounded-2xl border border-paper-line/80 bg-white/90 p-4 text-center text-xs text-slate-500 dark:border-paper-darkLine dark:bg-[#1C1916]/90">
                  {activeChannel.description || 'Broadcast channel updates appear here.'}
                  <div className="mt-1 text-[10px] text-slate-400">Subscriptions are private and separate from personal user profiles.</div>
                </div>

                {activeChannel.posts.map((post) => {
                  const grouped = new Map();
                  for (const r of post.reactions || []) grouped.set(r.emoji, (grouped.get(r.emoji) || 0) + 1);
                  return (
                    <article key={post._id} className="rounded-2xl border border-paper-line/80 bg-white p-4 shadow-soft dark:border-paper-darkLine dark:bg-[#221F1B]">
                      {post.kind === 'poll' && post.poll ? (
                        <div className="space-y-2">
                          <h4 className="text-sm font-bold">{post.poll.question}</h4>
                          {(() => {
                            const total = post.poll.options.reduce((s, o) => s + (o.votes?.length || 0), 0);
                            return post.poll.options.map((opt) => {
                              const count = opt.votes?.length || 0;
                              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                              const voted = (opt.votes || []).includes(user._id);
                              return (
                                <button
                                  key={opt.id}
                                  onClick={() => votePost(post._id, opt.id)}
                                  className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition ${
                                    voted ? 'border-brand-500 bg-brand-50 dark:bg-brand-600/15' : 'border-paper-line dark:border-paper-darkLine'
                                  }`}
                                >
                                  <div className="absolute inset-y-0 left-0 bg-brand-500/15 transition-all" style={{ width: `${pct}%` }} />
                                  <div className="relative z-10 flex justify-between">
                                    <span className="font-semibold">{voted ? '✓ ' : ''}{opt.text}</span>
                                    <span className="tabular-nums text-slate-500">{pct}% ({count})</span>
                                  </div>
                                </button>
                              );
                            });
                          })()}
                        </div>
                      ) : (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.text}</p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-paper-darkLine">
                        <div className="flex flex-wrap items-center gap-1">
                          {Array.from(grouped.entries()).map(([em, cnt]) => (
                            <button
                              key={em}
                              onClick={() => reactPost(post._id, em)}
                              className="inline-flex items-center gap-1 rounded-full border border-paper-line bg-slate-50 px-2 py-0.5 text-[11px] dark:border-paper-darkLine dark:bg-paper-darkSoft"
                            >
                              {em} <span className="font-semibold tabular-nums">{cnt}</span>
                            </button>
                          ))}
                          {QUICK_REACTIONS.slice(0, 4).map((em) => (
                            <button
                              key={`q-${em}`}
                              onClick={() => reactPost(post._id, em)}
                              className="rounded-full px-1.5 py-0.5 text-xs opacity-50 transition hover:bg-slate-100 hover:opacity-100 dark:hover:bg-slate-800"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {post.views || 1}</span>
                          <span>{formatRelativeTime(post.createdAt)}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {activeChannel.canPost ? (
              <form onSubmit={publishPost} className="flex items-center gap-2 border-t border-paper-line/80 bg-white px-5 py-3 dark:border-paper-darkLine dark:bg-[#1C1916]">
                <button
                  type="button"
                  onClick={() => setPollOpen(true)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Broadcast poll"
                >
                  <BarChart3 className="h-5 w-5" />
                </button>
                <input
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder={`Broadcast an update to ${activeChannel.name}…`}
                  className="flex-1 rounded-xl border border-paper-line bg-[#F3EDE2] px-4 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-paper-darkLine dark:bg-[#221F1B]"
                />
                <button type="submit" className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="border-t border-paper-line/80 bg-white py-3 text-center text-xs text-slate-400 dark:border-paper-darkLine dark:bg-[#1C1916]">
                Only channel admins & moderators can broadcast posts. You can react and vote in polls.
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Channel Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setCreateOpen(false)}>
          <form onSubmit={createChannel} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Create Broadcast Channel</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Channel name" required className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <input value={newHandle} onChange={(e) => setNewHandle(e.target.value)} placeholder="Handle (e.g. my_updates)" className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <textarea rows={2} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What is this channel about?" className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <div className="grid grid-cols-2 gap-2">
              <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="rounded-xl border border-paper-line px-3 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft">
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={newVis} onChange={(e) => setNewVis(e.target.value)} className="rounded-xl border border-paper-line px-3 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft">
                <option value="public">Public (Discoverable)</option>
                <option value="private">Private (Invite only)</option>
              </select>
            </div>
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Create Channel</button>
          </form>
        </div>
      )}

      {/* Channel Poll Modal */}
      {pollOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setPollOpen(false)}>
          <form onSubmit={publishPoll} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
            <h3 className="text-base font-bold">Broadcast Channel Poll</h3>
            <input value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="Poll question…" required className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            {pollOpts.map((o, idx) => (
              <input key={idx} value={o} onChange={(e) => setPollOpts((a) => a.map((v, i) => (i === idx ? e.target.value : v)))} placeholder={`Option ${idx + 1}`} className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            ))}
            {pollOpts.length < 5 && (
              <button type="button" onClick={() => setPollOpts((a) => [...a, ''])} className="text-xs font-semibold text-brand-600">+ Add option</button>
            )}
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white">Post Poll</button>
          </form>
        </div>
      )}
    </div>
  );
}
