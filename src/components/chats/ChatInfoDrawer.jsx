import React from 'react';
import {
  Archive,
  Ban,
  BellOff,
  Clock,
  Flag,
  Lock,
  Pin,
  QrCode,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatTimerLabel, getInviteUrl } from '../../utils/format.js';

export function ChatInfoDrawer({ conversation }) {
  const { user, setInfoOpen, refreshConversations, setQrModal, toast } = useApp();
  if (!conversation) return null;

  const isGroup = conversation.type === 'group' || conversation.type === 'announcement';
  const isSelf = conversation.type === 'self';
  const peer = conversation.peerUser;
  const isAdmin = (conversation.admins || []).includes(user._id);

  const updatePref = async (patch, label) => {
    await api(`/api/chats/${conversation._id}/prefs`, { method: 'PATCH', body: patch });
    await refreshConversations();
    if (label) toast(label, 'success');
  };

  const updateTimer = async (sec) => {
    await api(`/api/chats/${conversation._id}`, { method: 'PATCH', body: { disappearingTimerSec: Number(sec) } });
    await refreshConversations();
    toast(`Disappearing messages: ${formatTimerLabel(Number(sec))}`, 'success');
  };

  const updateMemberRole = async (targetUserId, action) => {
    try {
      await api(`/api/chats/${conversation._id}/members`, { method: 'POST', body: { action, userId: targetUserId } });
      await refreshConversations();
      toast('Member permissions updated', 'success');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const toggleBlock = async () => {
    if (!peer) return;
    if (conversation.isBlockedPeer) {
      await api(`/api/users/block/${peer._id}`, { method: 'DELETE' });
      toast(`Unblocked @${peer.username}`, 'success');
    } else {
      await api(`/api/users/block/${peer._id}`, { method: 'POST' });
      toast(`Blocked @${peer.username}`, 'info');
    }
    await refreshConversations();
  };

  const report = async () => {
    if (!peer) return;
    await api('/api/users/report', {
      method: 'POST',
      body: { targetUserId: peer._id, conversationId: conversation._id, reason: 'Reported from chat details' },
    });
    toast('Report submitted', 'success');
  };

  const openQr = () => {
    const token = isGroup ? conversation.inviteToken : peer?.inviteToken;
    if (!token) return;
    const link = getInviteUrl(isGroup ? 'group' : 'user', token);
    setQrModal({
      badge: isGroup ? 'Group Invite QR' : 'Direct Chat QR',
      title: conversation.displayTitle,
      subtitle: isGroup ? `${conversation.participants.length} members` : `@${peer?.username}`,
      value: link,
      link,
    });
  };

  return (
    <aside className="folio-card hidden h-full w-80 shrink-0 flex-col overflow-y-auto rounded-[28px] xl:flex">
      <div className="flex h-[68px] items-center justify-between border-b border-paper-line px-5 dark:border-paper-darkLine">
        <h3 className="font-display text-lg font-semibold">Dialogue Details</h3>
        <button onClick={() => setInfoOpen(false)} className="rounded-xl p-1 text-stone-400 hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-col items-center px-5 py-6 text-center">
        <Avatar name={conversation.displayTitle} color={conversation.displayAvatarColor} url={peer?.avatarUrl} size={72} />
        <h4 className="mt-3 text-base font-bold">{conversation.displayTitle}</h4>
        <p className="text-xs text-slate-500">
          {isSelf
            ? 'Private personal notes'
            : isGroup
              ? `${conversation.participants.length} members`
              : `@${peer?.username}${peer?.phoneHidden ? ' · Number hidden' : peer?.phone ? ` · ${peer.phone}` : ''}`}
        </p>
        {(peer?.about || conversation.description) && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{isGroup ? conversation.description : peer?.about}</p>
        )}
        {!isSelf && (
          <button
            onClick={openQr}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-paper-line px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-paper-darkLine dark:hover:bg-slate-800"
          >
            <QrCode className="h-3.5 w-3.5" /> Invite Link & QR
          </button>
        )}
      </div>

      <div className="space-y-2 border-t border-slate-100 px-4 py-4 dark:border-paper-darkLine">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Chat Controls</div>
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs dark:bg-paper-darkSoft/60">
          <span className="flex items-center gap-2 font-medium"><Clock className="h-4 w-4 text-amber-500" /> Disappearing messages</span>
          <select
            value={conversation.disappearingTimerSec || 0}
            onChange={(e) => updateTimer(e.target.value)}
            className="rounded-lg border border-paper-line bg-white px-2 py-1 text-[11px] font-semibold outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft"
          >
            <option value={0}>Off</option>
            <option value={30}>30 sec (demo)</option>
            <option value={86400}>24 hours</option>
            <option value={604800}>7 days</option>
            <option value={7776000}>90 days</option>
          </select>
        </div>

        <button
          onClick={() => updatePref({ pinned: !conversation.prefs?.pinned }, conversation.prefs?.pinned ? 'Chat unpinned' : 'Chat pinned')}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="flex items-center gap-2"><Pin className="h-4 w-4 text-slate-500" /> Pin chat</span>
          <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{conversation.prefs?.pinned ? 'On' : 'Off'}</span>
        </button>

        <button
          onClick={() => updatePref({ muted: !conversation.prefs?.muted }, conversation.prefs?.muted ? 'Unmuted' : 'Muted')}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="flex items-center gap-2"><BellOff className="h-4 w-4 text-slate-500" /> Mute notifications</span>
          <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{conversation.prefs?.muted ? 'Muted' : 'Active'}</span>
        </button>

        <button
          onClick={() => updatePref({ archived: !conversation.prefs?.archived }, conversation.prefs?.archived ? 'Unarchived' : 'Moved to Archived')}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="flex items-center gap-2"><Archive className="h-4 w-4 text-slate-500" /> Archive chat</span>
          <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{conversation.prefs?.archived ? 'Archived' : 'No'}</span>
        </button>

        <button
          onClick={() => updatePref({ locked: !conversation.prefs?.locked }, conversation.prefs?.locked ? 'Removed from Locked Chats' : 'Moved to Locked Chats')}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-500" /> Lock chat with PIN</span>
          <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{conversation.prefs?.locked ? 'Locked' : 'Off'}</span>
        </button>
      </div>

      {/* Group Members & Roles */}
      {isGroup && (
        <div className="border-t border-slate-100 px-4 py-4 dark:border-paper-darkLine">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Members ({conversation.participantsInfo?.length || 0})
          </div>
          <div className="space-y-2">
            {(conversation.participantsInfo || []).map((m) => {
              const role = (conversation.admins || []).includes(m._id)
                ? 'Admin'
                : (conversation.moderators || []).includes(m._id)
                  ? 'Mod'
                  : 'Member';
              return (
                <div key={m._id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <Avatar name={m.name} color={m.avatarColor} size={30} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{m.name}{m._id === user._id ? ' (You)' : ''}</div>
                      <div className="truncate text-[10px] text-slate-400">@{m.username}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      role === 'Admin' ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-300' :
                      role === 'Mod' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' :
                      'bg-slate-100 text-slate-500 dark:bg-paper-darkSoft'
                    }`}>
                      {role}
                    </span>
                    {isAdmin && m._id !== user._id && role === 'Member' && (
                      <button
                        onClick={() => updateMemberRole(m._id, 'make_mod')}
                        title="Promote to moderator"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Shield className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Privacy & Safety */}
      {!isGroup && !isSelf && peer && (
        <div className="mt-auto space-y-1.5 border-t border-slate-100 px-4 py-4 dark:border-paper-darkLine">
          <button
            onClick={toggleBlock}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            {conversation.isBlockedPeer ? <UserCheck className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
            {conversation.isBlockedPeer ? `Unblock ${peer.name}` : `Block ${peer.name}`}
          </button>
          <button
            onClick={report}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Flag className="h-4 w-4" /> Report user
          </button>
        </div>
      )}
    </aside>
  );
}
