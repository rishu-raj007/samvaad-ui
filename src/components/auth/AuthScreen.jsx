import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';

export function BrandMark({ size = 40 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center bg-gradient-to-br from-[#D9531E] via-[#C2410C] to-[#7C2D12] text-[#FCF9F4] shadow-soft"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.30) }}
    >
      {/* Interlocking dialogue waves forming a minimal geometric 'S' */}
      <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M22.5 9.5C20.5 7.5 17 7 13.5 8C9.8 9.1 8 11.4 8.5 13.8C9 16.3 12 16.6 16 16.8C20 17 23 17.5 23.5 20.1C24 22.8 21.8 25 18 25.5C14.5 26 11.2 25 9.2 22.8"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="22.8" cy="9.2" r="2" fill="#FDE68A" />
        <circle cx="9.2" cy="22.8" r="2" fill="#FDE68A" />
      </svg>
    </div>
  );
}

export function AuthScreen() {
  const { login, register, toast } = useApp();
  const [mode, setMode] = useState('login');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('+91');
  const [regPassword, setRegPassword] = useState('');
  const [hidePhoneNumber, setHidePhoneNumber] = useState(false);

  useEffect(() => {
    api('/api/auth/demo-accounts')
      .then((d) => setDemoAccounts(d.accounts || []))
      .catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login({ identifier, password });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (demoUsername) => {
    setBusy(true);
    try {
      await login({ demoUsername });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register({ name, username, phone, password: regPassword, hidePhoneNumber });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-desk flex min-h-full w-full items-center justify-center overflow-y-auto p-4 md:p-8">
      <div className="grid w-full max-w-[1120px] grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Editorial Showcase Panel */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-[32px] bg-[#1C1714] p-8 text-[#F8F3EA] shadow-elevated lg:col-span-6 lg:p-11">
          <div className="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-ink-600/25 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <BrandMark size={44} />
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-tight">Samvaad</h1>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/80">
                  Private Dialogue Studio
                </p>
              </div>
            </div>

            <h2 className="mt-10 font-display text-3xl font-medium leading-[1.12] tracking-tight sm:text-4xl lg:text-[42px]">
              Conversations crafted like a <em className="text-brand-300 not-italic underline decoration-brand-500/50 decoration-2 underline-offset-8">quiet room</em>, not a feed.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300/85">
              Reach anyone by mobile number or username directly — zero friend requests, no timelines, no algorithms. Keep your channels separate from your personal identity.
            </p>
          </div>

          {/* Live Editorial Preview Strip */}
          <div className="relative z-10 mt-10 space-y-2.5 rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-stone-400">
              <span>Live Dialogue Card Preview</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Active
              </span>
            </div>
            <div className="rounded-2xl border-l-[3px] border-ink-400 bg-white/[0.06] px-3.5 py-2.5 text-xs">
              <div className="mb-0.5 flex justify-between text-[10px]">
                <span className="font-semibold text-ink-100">Priya Nair</span>
                <span className="font-mono text-stone-400">17:12</span>
              </div>
              <p className="text-stone-200">Switched to username-only mode. Can we sync the channel poll before Friday?</p>
            </div>
            <div className="rounded-2xl border-l-[3px] border-brand-400 bg-brand-600/20 px-3.5 py-2.5 text-xs">
              <div className="mb-0.5 flex justify-between text-[10px]">
                <span className="font-semibold text-amber-200">You</span>
                <span className="font-mono text-stone-300">17:13 · Read</span>
              </div>
              <p className="text-stone-100">Already live — kept our broadcast channel completely independent from profiles.</p>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap gap-2 font-mono text-[10px] text-stone-300/80">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Zero Friend Requests</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Unknown-Sender Inbox</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">WebRTC Calling</span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">24h Status</span>
          </div>
        </section>

        {/* Form & Quick Access Folio */}
        <section className="folio-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-2xl bg-paper-soft p-1 dark:bg-paper-darkSoft">
                <button
                  onClick={() => setMode('login')}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    mode === 'login'
                      ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white'
                      : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => setMode('register')}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    mode === 'register'
                      ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white'
                      : 'text-stone-500 hover:text-stone-900 dark:text-stone-400'
                  }`}
                >
                  Join Samvaad
                </button>
              </div>
              <span className="hidden items-center gap-1 font-mono text-[10px] font-medium text-brand-700 dark:text-brand-300 sm:inline-flex">
                <Lock className="h-3 w-3" /> Device-Bound Sessions
              </span>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-7 space-y-4">
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-wider text-stone-500">
                    Username or Mobile Number
                  </label>
                  <input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="@aarav or +919820100001"
                    className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-4 py-3 text-sm outline-none transition focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft dark:focus:border-brand-400"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-wider text-stone-500">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-4 py-3 pr-10 text-sm outline-none transition focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft dark:focus:border-brand-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700 disabled:opacity-60"
                >
                  {busy ? 'Opening studio…' : 'Enter Samvaad'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-stone-500">Full Name</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Sharma"
                      className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-stone-500">Username</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ananya_s"
                      className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-stone-500">Mobile Number</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+919820199999"
                      className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-stone-500">Password</label>
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white dark:border-paper-darkLine dark:bg-paper-darkSoft"
                      required
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-paper-line bg-paper-bg/50 px-3.5 py-2.5 dark:border-paper-darkLine dark:bg-paper-darkSoft">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    <div>
                      <div className="text-xs font-semibold">Hide my mobile number</div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">Communicate via @username only</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hidePhoneNumber}
                    onChange={(e) => setHidePhoneNumber(e.target.checked)}
                    className="h-4 w-4 accent-[#C2410C]"
                  />
                </label>

                <button
                  disabled={busy}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                >
                  {busy ? 'Creating profile…' : 'Create Samvaad Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>

          {demoAccounts.length > 0 && (
            <div className="mt-8 border-t border-paper-line pt-5 dark:border-paper-darkLine">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <Sparkles className="h-3 w-3 text-brand-600" /> Instant Demo Access
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-500" /> One-click session
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {demoAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc._id}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemo(acc.username)}
                    className="flex items-center gap-2.5 rounded-2xl border border-paper-line bg-paper-bg/40 p-2.5 text-left transition hover:border-brand-500/60 hover:bg-brand-50/70 dark:border-paper-darkLine dark:bg-paper-darkSoft/60 dark:hover:border-brand-500/50"
                  >
                    <Avatar name={acc.name} color={acc.avatarColor} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{acc.name}</div>
                      <div className="truncate font-mono text-[10px] text-stone-500 dark:text-stone-400">@{acc.username}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
