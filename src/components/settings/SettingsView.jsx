import React, { useEffect, useState } from 'react';
import {
  Ban,
  Laptop,
  Lock,
  LogOut,
  Moon,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime, getInviteUrl } from '../../utils/format.js';

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <div>
        <div className="text-xs font-semibold">{label}</div>
        {hint && <div className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</div>}
      </div>
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#C2410C]" />
    </label>
  );
}

function SelectRow({ label, hint, value, options, onChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-2.5">
      <div>
        <div className="text-xs font-semibold">{label}</div>
        {hint && <div className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</div>}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-paper-line bg-slate-50 px-2.5 py-1.5 text-xs font-semibold outline-none dark:border-paper-darkLine dark:bg-paper-darkSoft"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function SettingsView() {
  const { user, setUser, theme, toggleTheme, logout, setQrModal, toast } = useApp();
  const [section, setSection] = useState('privacy'); // 'profile' | 'privacy' | 'devices' | 'blocked'
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [about, setAbout] = useState(user?.about || '');
  const [newPin, setNewPin] = useState('');
  const [sessions, setSessions] = useState([]);
  const [blocked, setBlocked] = useState([]);

  const loadSessions = () => api('/api/auth/sessions').then((d) => setSessions(d.sessions || [])).catch(() => {});
  const loadBlocked = () => api('/api/users/blocked').then((d) => setBlocked(d.blocked || [])).catch(() => {});

  useEffect(() => {
    loadSessions();
    loadBlocked();
  }, []);

  const updatePrivacy = async (patch) => {
    try {
      const res = await api('/api/users/privacy', { method: 'PATCH', body: patch });
      setUser(res.user);
      toast('Privacy setting saved', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/users/profile', { method: 'PATCH', body: { name, username, about } });
      setUser(res.user);
      toast('Profile updated', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const savePin = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/users/chat-lock/pin', { method: 'POST', body: { pin: newPin } });
      setUser(res.user);
      setNewPin('');
      toast('Locked chats PIN updated', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const revokeSession = async (id) => {
    await api(`/api/auth/sessions/${id}`, { method: 'DELETE' });
    loadSessions();
    toast('Session revoked', 'info');
  };

  const revokeOthers = async () => {
    const res = await api('/api/auth/sessions/revoke-others', { method: 'POST' });
    loadSessions();
    toast(`Logged out ${res.revokedCount} other device(s)`, 'success');
  };

  const openLinkDeviceQr = async () => {
    const res = await api('/api/auth/sessions/link-device', { method: 'POST', body: { deviceName: 'Companion Device' } });
    setQrModal({
      badge: 'Multi-Device Pairing',
      title: 'Link a New Device',
      subtitle: 'Scan from another Samvaad client (expires in 5 minutes)',
      value: res.qrPayload,
      link: res.qrPayload,
    });
  };

  const openMyInviteQr = () => {
    const link = getInviteUrl('user', user.inviteToken);
    setQrModal({
      badge: 'Direct Invite Link & QR',
      title: user.name,
      subtitle: `@${user.username}`,
      value: link,
      link,
      onReset: async () => {
        const res = await api('/api/users/invite/reset', { method: 'POST' });
        setUser(res.user);
        toast('Invite link reset', 'success');
        const nextLink = getInviteUrl('user', res.inviteToken);
        setQrModal((prev) => (prev ? { ...prev, value: nextLink, link: nextLink } : null));
      },
    });
  };

  const unblock = async (targetId) => {
    await api(`/api/users/block/${targetId}`, { method: 'DELETE' });
    loadBlocked();
    toast('User unblocked', 'success');
  };

  const p = user?.privacy || {};

  return (
    <div className="flex h-full min-w-0 flex-1 overflow-hidden pb-20 md:gap-3 md:pb-0">
      {/* Left Navigation */}
      <aside className="folio-card hidden h-full w-72 shrink-0 flex-col rounded-[28px] p-5 md:flex">
        <h1 className="px-2 font-display text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mb-4 px-2 font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">Privacy & Linked Devices</p>

        <div className="space-y-1">
          {[
            { id: 'privacy', label: 'Privacy & Spam Protection', icon: ShieldCheck },
            { id: 'profile', label: 'Profile & Username', icon: User },
            { id: 'devices', label: 'Linked Devices & Sessions', icon: Laptop },
            { id: 'blocked', label: `Blocked Users (${blocked.length})`, icon: Ban },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                section === item.id
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/15 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-auto space-y-2 border-t border-slate-100 pt-4 dark:border-paper-darkLine">
          <button
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-500" />}
              Appearance
            </span>
            <span className="capitalize text-slate-400">{theme}</span>
          </button>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="folio-card flex-1 overflow-y-auto rounded-none p-5 md:rounded-[28px] md:p-8">
        <div className="mx-auto max-w-2xl space-y-6">
          {/* Mobile section switcher */}
          <div className="flex gap-1.5 overflow-x-auto md:hidden">
            {[
              { id: 'privacy', label: 'Privacy' },
              { id: 'profile', label: 'Profile' },
              { id: 'devices', label: 'Devices' },
              { id: 'blocked', label: 'Blocked' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSection(t.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  section === t.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 dark:bg-paper-darkSoft dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {section === 'privacy' && (
            <>
              <div className="rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
                <h2 className="text-base font-bold">Discovery & Identity Privacy</h2>
                <p className="mb-3 text-xs text-slate-500">Control how people find and reach you — no friend requests needed.</p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <ToggleRow
                    label="Hide mobile number (username-only mode)"
                    hint="Others see only your @username and cannot see your phone number."
                    checked={p.hidePhoneNumber}
                    onChange={(v) => updatePrivacy({ hidePhoneNumber: v })}
                  />
                  <ToggleRow
                    label="Allow lookup by mobile number"
                    hint="Exact-match, rate-limited to prevent unauthorized enumeration."
                    checked={p.findByPhone}
                    onChange={(v) => updatePrivacy({ findByPhone: v })}
                  />
                  <ToggleRow
                    label="Allow lookup by @username"
                    checked={p.findByUsername}
                    onChange={(v) => updatePrivacy({ findByUsername: v })}
                  />
                  <SelectRow
                    label="Who can message me"
                    value={p.whoCanMessage || 'unknown_inbox'}
                    options={[
                      { value: 'everyone', label: 'Everyone (Direct)' },
                      { value: 'unknown_inbox', label: 'Unknown-sender inbox' },
                      { value: 'contacts', label: 'Synced contacts only' },
                    ]}
                    onChange={(v) => updatePrivacy({ whoCanMessage: v, unknownSenderInbox: v === 'unknown_inbox' })}
                  />
                </div>
              </div>

              <div className="rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
                <h2 className="text-base font-bold">Spam Protection & Visibility</h2>
                <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  <ToggleRow
                    label="Silence unknown callers"
                    hint="Calls from non-contacts log quietly without ringing."
                    checked={p.silenceUnknownCallers}
                    onChange={(v) => updatePrivacy({ silenceUnknownCallers: v })}
                  />
                  <ToggleRow
                    label="Read receipts"
                    hint="If turned off, you won't send or see read checkmarks."
                    checked={p.readReceipts}
                    onChange={(v) => updatePrivacy({ readReceipts: v })}
                  />
                  <SelectRow
                    label="Who can add me to groups"
                    value={p.whoCanAddToGroups || 'everyone'}
                    options={[
                      { value: 'everyone', label: 'Everyone' },
                      { value: 'contacts', label: 'My contacts' },
                      { value: 'nobody', label: 'Nobody (invite only)' },
                    ]}
                    onChange={(v) => updatePrivacy({ whoCanAddToGroups: v })}
                  />
                  <SelectRow
                    label="Profile picture visibility"
                    value={p.profilePhotoVisibility || 'everyone'}
                    options={[
                      { value: 'everyone', label: 'Everyone' },
                      { value: 'contacts', label: 'My contacts' },
                      { value: 'nobody', label: 'Nobody' },
                    ]}
                    onChange={(v) => updatePrivacy({ profilePhotoVisibility: v })}
                  />
                  <SelectRow
                    label="Last seen & online visibility"
                    value={p.lastSeenVisibility || 'everyone'}
                    options={[
                      { value: 'everyone', label: 'Everyone' },
                      { value: 'contacts', label: 'My contacts' },
                      { value: 'nobody', label: 'Nobody' },
                    ]}
                    onChange={(v) => updatePrivacy({ lastSeenVisibility: v })}
                  />
                  <SelectRow
                    label="Default status visibility"
                    value={p.statusVisibilityDefault || 'contacts'}
                    options={[
                      { value: 'everyone', label: 'Everyone' },
                      { value: 'contacts', label: 'My contacts' },
                      { value: 'contacts_except', label: 'Contacts except…' },
                      { value: 'only_share_with', label: 'Only share with…' },
                    ]}
                    onChange={(v) => updatePrivacy({ statusVisibilityDefault: v })}
                  />
                </div>
              </div>

              <form onSubmit={savePin} className="rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
                <h2 className="flex items-center gap-2 text-base font-bold"><Lock className="h-4 w-4 text-brand-600" /> Locked Chats Passcode</h2>
                <p className="mt-1 text-xs text-slate-500">{p.hasChatLockPin ? 'A PIN is currently active.' : 'No PIN set yet.'} Set a 4–8 digit PIN.</p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="New PIN (4–8 digits)"
                    className="flex-1 rounded-xl border border-paper-line px-3.5 py-2 text-sm outline-none focus:border-brand-500 dark:border-paper-darkLine dark:bg-paper-darkSoft"
                  />
                  <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">
                    Save PIN
                  </button>
                </div>
              </form>
            </>
          )}

          {section === 'profile' && (
            <form onSubmit={saveProfile} className="space-y-4 rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={user?.name} color={user?.avatarColor} size={56} />
                  <div>
                    <h2 className="text-base font-bold">{user?.name}</h2>
                    <p className="text-xs text-slate-500">@{user?.username} · {user?.phone}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openMyInviteQr}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-paper-darkLine dark:hover:bg-slate-800"
                >
                  <QrCode className="h-4 w-4" /> QR & Invite Link
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Display Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Unique Username</label>
                <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">About</label>
                <input value={about} onChange={(e) => setAbout(e.target.value)} className="w-full rounded-xl border border-paper-line px-3.5 py-2.5 text-sm dark:border-paper-darkLine dark:bg-paper-darkSoft" />
              </div>
              <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Save Changes</button>
            </form>
          )}

          {section === 'devices' && (
            <div className="space-y-4 rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">Active Sessions & Linked Devices</h2>
                  <p className="text-xs text-slate-500">Rotating JWT refresh tokens bound per device session.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={openLinkDeviceQr}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    <QrCode className="h-3.5 w-3.5" /> Link Device
                  </button>
                  <button
                    onClick={revokeOthers}
                    className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/30"
                  >
                    Log out others
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {sessions.map((s) => (
                  <div key={s._id} className="flex items-center justify-between rounded-2xl border border-paper-line/80 p-3.5 dark:border-paper-darkLine">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-paper-darkSoft dark:text-slate-300">
                        {s.deviceType === 'mobile' ? <Smartphone className="h-5 w-5" /> : <Laptop className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold">
                          {s.deviceName}
                          {s.isCurrent && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                              This device
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{s.location} · Active {formatRelativeTime(s.lastActiveAt)}</div>
                      </div>
                    </div>
                    {!s.isCurrent && (
                      <button
                        onClick={() => revokeSession(s._id)}
                        className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Revoke session"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'blocked' && (
            <div className="rounded-3xl border border-paper-line/80 bg-white p-6 shadow-soft dark:border-paper-darkLine dark:bg-[#1C1916]">
              <h2 className="text-base font-bold">Blocked Users</h2>
              <p className="mb-4 text-xs text-slate-500">Blocked users cannot message you, call you, or view your status.</p>
              {blocked.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">You haven&apos;t blocked anyone.</p>
              ) : (
                <div className="space-y-2">
                  {blocked.map((b) => (
                    <div key={b._id} className="flex items-center justify-between rounded-xl border border-paper-line p-3 text-xs dark:border-paper-darkLine">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={b.name} color={b.avatarColor} size={34} />
                        <div>
                          <div className="font-semibold">{b.name}</div>
                          <div className="text-[11px] text-slate-400">@{b.username}</div>
                        </div>
                      </div>
                      <button onClick={() => unblock(b._id)} className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold hover:bg-slate-200 dark:bg-paper-darkSoft">
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mobile Sign Out */}
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-xs font-semibold text-rose-600 md:hidden dark:border-rose-900/50 dark:bg-[#1C1916]"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </main>
    </div>
  );
}
