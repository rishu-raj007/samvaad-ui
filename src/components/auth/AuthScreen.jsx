import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, MessageSquare, ShieldCheck, Smartphone, Users, Radio, Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { Avatar } from '../common/Avatar.jsx';

export function BrandMark({ size = 40 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D6E6E] via-[#0F8A8A] to-[#0B4344] text-white shadow-soft"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 32 32" className="h-[60%] w-[60%]" fill="none">
        <path
          d="M7 10.5C7 8.567 8.567 7 10.5 7H21.5C23.433 7 25 8.567 25 10.5V17.5C25 19.433 23.433 21 21.5 21H14.5L9.5 25V21H10.5C8.567 21 7 19.433 7 17.5V10.5Z"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="12.5" cy="14" r="1.6" fill="currentColor" />
        <circle cx="19.5" cy="14" r="1.6" fill="currentColor" opacity="0.7" />
      </svg>
    </div>
  );
}

export function AuthScreen() {
  const { login, register, toast } = useApp();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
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
    <div className="flex min-h-full w-full items-center justify-center overflow-y-auto bg-[#F5F4EF] p-4 dark:bg-[#0C1116] md:p-8">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-elevated dark:border-slate-800 dark:bg-[#131A22] lg:grid-cols-12">
        {/* Left brand showcase */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#0B3B3B] via-[#0D5B5B] to-[#082B2E] p-8 text-white lg:col-span-5 lg:p-10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-teal-300/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-60 w-60 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <BrandMark size={44} />
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Aaj-Kal</h1>
                <p className="text-xs font-medium text-teal-200/80">Fast, private messaging & communities</p>
              </div>
            </div>

            <h2 className="mt-10 text-2xl font-bold leading-snug tracking-tight lg:text-3xl">
              Direct conversations.
              <br />
              <span className="text-teal-300">Zero social noise.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-teal-100/75">
              Message anyone by mobile number or username without friend requests. Keep your number private, organize communities, and follow broadcast channels separately from your profile.
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-3">
            {[
              { icon: MessageSquare, label: 'Direct 1:1, groups, voice notes, polls & view-once' },
              { icon: ShieldCheck, label: 'Unknown-sender inbox, anti-enumeration & multi-device sessions' },
              { icon: Users, label: 'Public & private communities with announcement groups' },
              { icon: Radio, label: 'Independent broadcast channels & 24h status updates' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-xs text-teal-50/90">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <item.icon className="h-3.5 w-3.5 text-teal-300" />
                </div>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right auth panel */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                <button
                  onClick={() => setMode('login')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2733] dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => setMode('register')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2733] dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  Create Account
                </button>
              </div>
              <span className="hidden items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 sm:inline-flex">
                <Lock className="h-3 w-3" /> Private Session Auth
              </span>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Username or Mobile Number</label>
                  <input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="@aarav or +919820100001"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60 dark:focus:border-teal-400"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 pr-10 text-sm outline-none transition focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60 dark:focus:border-teal-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  disabled={busy}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                >
                  {busy ? 'Signing in...' : 'Sign In to Aaj-Kal'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Full Name</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Sharma"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Unique Username</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ananya_s"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Mobile Number</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+919820199999"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Password</label>
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900/60"
                      required
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/50">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-4 w-4 text-brand-600 dark:text-teal-400" />
                    <div>
                      <div className="text-xs font-semibold">Hide my mobile number</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Communicate using only your @username</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hidePhoneNumber}
                    onChange={(e) => setHidePhoneNumber(e.target.checked)}
                    className="h-4 w-4 accent-[#0D6E6E]"
                  />
                </label>

                <button
                  disabled={busy}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                >
                  {busy ? 'Creating account...' : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>

          {/* Instant demo accounts */}
          {demoAccounts.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Sparkles className="h-3 w-3 text-brand-500" /> Quick Demo Sign-In
                </span>
                <span className="text-[11px] text-slate-400">Password: <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">aajkal123</code></span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {demoAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc._id}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemo(acc.username)}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 p-2.5 text-left transition hover:border-brand-500/50 hover:bg-brand-50/40 dark:border-slate-800 dark:hover:border-teal-500/40 dark:hover:bg-teal-950/30"
                  >
                    <Avatar name={acc.name} color={acc.avatarColor} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{acc.name}</div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">@{acc.username} · {acc.phone}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
