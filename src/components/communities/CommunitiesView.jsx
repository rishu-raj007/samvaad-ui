import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Lock,
  Megaphone,
  Plus,
  QrCode,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime, getInviteUrl } from '../../utils/format.js';

export function CommunitiesView() {
  const { user, communities, refreshCommunities, refreshConversations, openConversation, setQrModal, toast } = useApp();
  const [selectedId, setSelectedId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [category, setCategory] = useState('Technology');

  const [groupTitle, setGroupTitle] = useState('');
  const [groupDesc, setGroupDesc] = useState('');

  const active = useMemo(
    () => communities.find((c) => c._id === selectedId) || communities[0] || null,
    [communities, selectedId]
  );

  const createCommunity = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/communities', {
        method: 'POST',
        body: { name, description: desc, visibility, category },
      });
      await Promise.all([refreshCommunities(), refreshConversations()]);
      setSelectedId(res.community._id);
      setCreateOpen(false);
      setName(''); setDesc('');
      toast('Community created with announcement group', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const joinCommunity = async (id) => {
    await api(`/api/communities/${id}/join`, { method: 'POST' });
    await Promise.all([refreshCommunities(), refreshConversations()]);
    toast('Joined community & announcements group', 'success');
  };

  const addGroup = async (e) => {
    e.preventDefault();
    if (!active) return;
    try {
      await api(`/api/communities/${active._id}/groups`, {
        method: 'POST',
        body: { title: groupTitle, description: groupDesc },
      });
      await Promise.all([refreshCommunities(), refreshConversations()]);
      setGroupOpen(false);
      setGroupTitle(''); setGroupDesc('');
      toast('Group added to community', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const updateRole = async (memberId, role) => {
    try {
      await api(`/api/communities/${active._id}/roles`, { method: 'POST', body: { userId: memberId, role } });
      await refreshCommunities();
      toast('Community role updated', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const openQr = (comm) => {
    const link = getInviteUrl('community', comm.inviteToken);
    setQrModal({
      badge: `${comm.visibility === 'private' ? 'Private' : 'Public'} Community QR`,
      title: comm.name,
      subtitle: `${comm.memberCount} members · ${comm.groups.length} groups`,
      value: link,
      link,
    });
  };

  return (
    <div className="flex h-full min-w-0 flex-1 overflow-hidden pb-20 md:gap-3 md:pb-0">
      {/* Left list */}
      <aside className="folio-card flex h-full w-full shrink-0 flex-col overflow-hidden rounded-none md:w-[356px] md:rounded-[28px]">
        <div className="flex h-[68px] items-center justify-between px-5">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Communities</h1>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">Announcement & Group Hubs</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-4">
          {communities.map((comm) => (
            <button
              key={comm._id}
              onClick={() => setSelectedId(comm._id)}
              className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition ${
                active?._id === comm._id ? 'bg-brand-50 ring-1 ring-brand-500/20 dark:bg-brand-600/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <Avatar name={comm.name} color={comm.avatarColor} size={44} icon={<Users className="h-5 w-5" />} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold">{comm.name}</span>
                  {comm.visibility === 'private' && <Lock className="h-3 w-3 text-slate-400" />}
                </div>
                <p className="truncate text-[11px] text-slate-500">{comm.memberCount} members · {comm.groups.length + 1} groups</p>
                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-paper-darkSoft">
                  {comm.category}
                </span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Right detail */}
      <div className="folio-card hidden min-w-0 flex-1 overflow-y-auto rounded-[28px] p-6 md:block lg:p-8">
        {!active ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">Select or create a community.</div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            {/* Hero card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
              <div className="flex items-center gap-4">
                <Avatar name={active.name} color={active.avatarColor} size={64} icon={<Users className="h-7 w-7" />} />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold tracking-tight">{active.name}</h2>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
                      {active.visibility}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{active.description}</p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-400">
                    {active.memberCount} members · Your role: <span className="capitalize text-brand-600 dark:text-brand-300">{active.role}</span>
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openQr(active)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-paper-darkLine dark:hover:bg-slate-800"
                >
                  <QrCode className="h-4 w-4" /> Invite QR
                </button>
                {!active.isMember && (
                  <button onClick={() => joinCommunity(active._id)} className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
                    Join Community
                  </button>
                )}
              </div>
            </div>

            {/* Announcement group */}
            {active.announcementGroup && (
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Announcements</div>
                <button
                  onClick={() => openConversation(active.announcementGroup._id)}
                  className="flex w-full items-center justify-between rounded-2xl border border-brand-500/30 bg-brand-50/70 p-4 text-left transition hover:bg-brand-50 dark:bg-brand-600/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white">
                      <Megaphone className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">{active.announcementGroup.title}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">{active.announcementGroup.lastMessagePreview || 'Admin & moderator announcements only'}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-brand-600" />
                </button>
              </div>
            )}

            {/* Sub-groups */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Community Groups ({active.groups.length})</span>
                {(active.role === 'admin' || active.role === 'moderator') && (
                  <button
                    onClick={() => setGroupOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-600/15 dark:text-brand-300"
                  >
                    <Plus className="h-3 w-3" /> Add Group
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {active.groups.map((g) => (
                  <button
                    key={g._id}
                    onClick={() => openConversation(g._id)}
                    className="flex items-center justify-between rounded-2xl border border-paper-line/80 bg-white p-4 text-left shadow-soft transition hover:border-brand-500/40 dark:border-paper-darkLine dark:bg-[#1C1916]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{g.title}</div>
                      <div className="truncate text-xs text-slate-500">{g.lastMessagePreview || g.description}</div>
                      <div className="mt-1 text-[10px] text-slate-400">{g.memberCount} members · {formatRelativeTime(g.lastMessageAt)}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>

            {/* Members & Admin/Mod Permissions */}
            <div className="rounded-3xl border border-paper-line/80 bg-white p-5 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
              <div className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Members & Permissions</div>
              <div className="space-y-2.5">
                {active.membersInfo.map((m) => (
                  <div key={m._id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={m.name} color={m.avatarColor} size={34} />
                      <div>
                        <div className="font-semibold">{m.name}{m._id === user._id ? ' (You)' : ''}</div>
                        <div className="text-[11px] text-slate-400">@{m.username}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {active.role === 'admin' && m._id !== user._id ? (
                        <select
                          value={m.communityRole}
                          onChange={(e) => updateRole(m._id, e.target.value)}
                          className="rounded-lg border border-paper-line bg-slate-50 px-2 py-1 text-[11px] font-semibold outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft"
                        >
                          <option value="member">Member</option>
                          <option value="moderator">Moderator</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600 dark:bg-paper-darkSoft dark:text-slate-300">
                          {m.communityRole !== 'member' && <Shield className="h-3 w-3 text-brand-600" />}
                          {m.communityRole}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Community Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setCreateOpen(false)}>
          <form onSubmit={createCommunity} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New Community</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Community name" required className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Purpose & guidelines" className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <div className="grid grid-cols-2 gap-2">
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="rounded-xl border border-paper-line px-3 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft" />
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className="rounded-xl border border-paper-line px-3 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft">
                <option value="public">Public</option>
                <option value="private">Private (Invite only)</option>
              </select>
            </div>
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Create Community</button>
          </form>
        </div>
      )}

      {/* Add Group Modal */}
      {groupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setGroupOpen(false)}>
          <form onSubmit={addGroup} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
            <h3 className="text-base font-bold">Add Group to {active?.name}</h3>
            <input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="Group title" required className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <input value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} placeholder="Short description" className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white">Create Group</button>
          </form>
        </div>
      )}
    </div>
  );
}
