import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Forward,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { getInviteUrl } from '../../utils/format.js';

export function NewChatSearchModal({ onClose }) {
  const { startDirectChatWith, contacts, toast } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    try {
      const res = await api(`/api/users/lookup?q=${encodeURIComponent(query.trim())}`);
      setResults(res.results || []);
      setNote(res.antiEnumerationNote || '');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Start Direct Conversation</h3>
            <p className="text-[11px] text-slate-500">Find by exact mobile number or @username — no friend requests.</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={search} className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-paper-line bg-slate-50 px-3 py-2 dark:border-paper-darkLine dark:bg-paper-darkSoft">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="@rohan_v or +919820100005"
              className="flex-1 bg-transparent text-xs outline-none"
            />
          </div>
          <button disabled={busy} type="submit" className="rounded-xl bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
            {busy ? '…' : 'Find'}
          </button>
        </form>

        {note && (
          <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-500" /> {note}
          </p>
        )}

        <div className="mt-4 max-h-60 space-y-1.5 overflow-y-auto">
          {results !== null ? (
            results.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No discoverable account matched that exact username or number.</p>
            ) : (
              results.map((u) => (
                <button
                  key={u._id}
                  onClick={() => { onClose(); startDirectChatWith(u); }}
                  className="flex w-full items-center justify-between rounded-xl border border-paper-line p-2.5 text-left hover:border-brand-500/50 hover:bg-brand-50/40 dark:border-paper-darkLine"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={u.name} color={u.avatarColor} size={36} />
                    <div>
                      <div className="text-xs font-bold">{u.name}</div>
                      <div className="text-[11px] text-slate-500">@{u.username} {u.phoneHidden ? '· Phone hidden' : ''}</div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <MessageSquare className="h-3 w-3" /> Chat
                  </span>
                </button>
              ))
            )
          ) : (
            <>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registered Contacts ({contacts.length})</div>
              {contacts.map((c) => (
                <button
                  key={c.contactUserId}
                  onClick={() => { onClose(); startDirectChatWith(c.user); }}
                  className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={c.user?.name} color={c.user?.avatarColor} size={34} />
                    <div>
                      <div className="text-xs font-semibold">{c.user?.name}</div>
                      <div className="text-[11px] text-slate-500">@{c.user?.username}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">Message</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function ContactSyncModal({ onClose }) {
  const { user, refreshContacts, startDirectChatWith, toast } = useApp();
  const [granted, setGranted] = useState(false);
  const [synced, setSynced] = useState(null);
  const [busy, setBusy] = useState(false);

  const sampleDeviceContacts = [
    { name: 'Priya Nair', phone: '+919820100002' },
    { name: 'Kabir Rao', phone: '+919820100003' },
    { name: 'Rohan Verma', phone: '+919820100005' },
    { name: 'Vikram Patel (Unregistered)', phone: '+919820188888' },
    { name: 'Neha Kulkarni (Unregistered)', phone: '+919820177777' },
  ];

  const runSync = async () => {
    setBusy(true);
    try {
      const res = await api('/api/users/contacts/sync', {
        method: 'POST',
        body: { permissionGranted: true, entries: sampleDeviceContacts },
      });
      setSynced(res);
      await refreshContacts();
      toast(`Matched ${res.registered.length} registered contacts`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const copyInvite = async () => {
    await navigator.clipboard.writeText(getInviteUrl('user', user.inviteToken));
    toast('Invitation link copied to share!', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold"><UserPlus className="h-4 w-4 text-brand-600" /> Contact Sync</h3>
          <button onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {!synced ? (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Contact synchronization is completely optional. With your permission, Samvaad checks which contacts are already registered and lets you invite others via a private link.
            </p>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-paper-line p-3 text-xs dark:border-paper-darkLine">
              <input type="checkbox" checked={granted} onChange={(e) => setGranted(e.target.checked)} className="accent-[#C2410C]" />
              <span>I grant permission to match my sample mobile address book.</span>
            </label>
            <button
              disabled={!granted || busy}
              onClick={runSync}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busy ? 'Syncing…' : 'Sync Contacts'}
            </button>
          </div>
        ) : (
          <div className="max-h-80 space-y-4 overflow-y-auto">
            <div>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                Registered on Samvaad ({synced.registered.length})
              </div>
              <div className="space-y-1">
                {synced.registered.map((r) => (
                  <div key={r.user._id} className="flex items-center justify-between rounded-xl bg-emerald-50/50 px-3 py-2 text-xs dark:bg-emerald-950/20">
                    <span className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {r.savedName} (@{r.user.username})</span>
                    <button onClick={() => { onClose(); startDirectChatWith(r.user); }} className="font-semibold text-brand-700 dark:text-brand-300">Chat</button>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Not yet registered ({synced.unregistered.length})
              </div>
              <div className="space-y-1">
                {synced.unregistered.map((u) => (
                  <div key={u.phone} className="flex items-center justify-between rounded-xl border border-paper-line px-3 py-2 text-xs dark:border-paper-darkLine">
                    <div>
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-[10px] text-slate-400">{u.phone}</div>
                    </div>
                    <button onClick={copyInvite} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-brand-600">
                      <Copy className="h-3 w-3" /> Invite
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NewGroupModal({ onClose }) {
  const { contacts, refreshConversations, openConversation, toast } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState([]);

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/chats/groups', { method: 'POST', body: { title, description, memberIds: selected } });
      await refreshConversations();
      if (res.skipped?.length) toast(`Some members skipped due to group privacy settings`, 'info');
      toast('Group created', 'success');
      onClose();
      openConversation(res.conversation._id);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">New Group</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Group name" required className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="w-full rounded-xl border border-paper-line px-3.5 py-2 text-xs outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {contacts.map((c) => (
            <label key={c.contactUserId} className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800">
              <div className="flex items-center gap-2">
                <Avatar name={c.user?.name} color={c.user?.avatarColor} size={30} />
                <span className="font-semibold">{c.user?.name}</span>
              </div>
              <input type="checkbox" checked={selected.includes(c.contactUserId)} onChange={() => toggle(c.contactUserId)} className="accent-[#C2410C]" />
            </label>
          ))}
        </div>
        <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Create Group</button>
      </form>
    </div>
  );
}

export function BroadcastModal({ onClose }) {
  const { contacts, refreshBroadcasts, toast } = useApp();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/chats/broadcasts', { method: 'POST', body: { name, recipientIds: selected } });
      await refreshBroadcasts();
      toast('Broadcast list created', 'success');
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">New Broadcast List</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <p className="text-[11px] text-slate-500">Recipients receive messages privately in their own 1:1 chat with you.</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="List name (e.g. Weekend Plans)" required className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {contacts.map((c) => (
            <label key={c.contactUserId} className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800">
              <span className="font-semibold">{c.user?.name} (@{c.user?.username})</span>
              <input
                type="checkbox"
                checked={selected.includes(c.contactUserId)}
                onChange={() => setSelected((s) => (s.includes(c.contactUserId) ? s.filter((x) => x !== c.contactUserId) : [...s, c.contactUserId]))}
                className="accent-[#C2410C]"
              />
            </label>
          ))}
        </div>
        <button type="submit" disabled={!selected.length} className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
          Create List ({selected.length})
        </button>
      </form>
    </div>
  );
}

export function ForwardModal() {
  const { forwardMessage, setForwardMessage, conversations, sendMessage, toast } = useApp();
  if (!forwardMessage) return null;

  const handleForward = async (conv) => {
    try {
      await sendMessage({
        conversationId: conv._id,
        kind: forwardMessage.kind,
        text: forwardMessage.text,
        media: forwardMessage.media,
        contactCard: forwardMessage.contactCard,
        location: forwardMessage.location,
        forwarded: true,
      });
      toast(`Forwarded to ${conv.displayTitle}`, 'success');
      setForwardMessage(null);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setForwardMessage(null)}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#1C1916]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold"><Forward className="h-4 w-4 text-brand-600" /> Forward message</h3>
          <button onClick={() => setForwardMessage(null)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c._id}
              onClick={() => handleForward(c)}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Avatar name={c.displayTitle} color={c.displayAvatarColor} size={32} />
              <span className="flex-1 truncate font-semibold">{c.displayTitle}</span>
              <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">Send</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LockedPinModal({ onClose, onUnlocked }) {
  const { toast } = useApp();
  const [pin, setPin] = useState('');

  const verify = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/users/chat-lock/verify', { method: 'POST', body: { pin } });
      if (res.valid) onUnlocked();
      else toast('Incorrect PIN (demo PIN is 1234)', 'error');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={verify} onClick={(e) => e.stopPropagation()} className="w-full max-w-xs space-y-4 rounded-3xl bg-white p-6 text-center shadow-elevated dark:bg-[#1C1916]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-600/20 dark:text-brand-300">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-bold">Locked Chats</h3>
          <p className="text-[11px] text-slate-500">Enter your lock PIN to view (demo PIN: 1234).</p>
        </div>
        <input
          autoFocus
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="••••"
          className="w-full rounded-xl border border-paper-line px-4 py-2.5 text-center font-mono text-lg tracking-widest outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft"
        />
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-paper-line py-2 text-xs font-semibold dark:border-paper-darkLine">Cancel</button>
          <button type="submit" className="flex-1 rounded-xl bg-brand-600 py-2 text-xs font-semibold text-white hover:bg-brand-700">Unlock</button>
        </div>
      </form>
    </div>
  );
}
