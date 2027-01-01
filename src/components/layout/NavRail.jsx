import React from 'react';
import { MessageCircleMore, PhoneCall, Sparkles, Compass, SlidersHorizontal, Moon, Sun, QrCode } from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { BrandMark } from '../auth/AuthScreen.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { getInviteUrl } from '../../utils/format.js';

export function NavRail() {
  const {
    user,
    activeTab,
    setActiveTab,
    unreadChatsTotal,
    missedCallsCount,
    theme,
    toggleTheme,
    setQrModal,
    statuses,
  } = useApp();

  const hasNewStatus = (statuses.recent || []).length > 0;

  const items = [
    { id: 'chats', label: 'Chats', icon: MessageCircleMore, badge: unreadChatsTotal },
    { id: 'calls', label: 'Calls', icon: PhoneCall, badge: missedCallsCount, badgeTone: 'danger' },
    { id: 'updates', label: 'Updates', icon: Sparkles, dot: hasNewStatus },
    { id: 'communities', label: 'Communities', icon: Compass },
    { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
  ];

  const openMyQr = () => {
    if (!user) return;
    const link = getInviteUrl('user', user.inviteToken);
    setQrModal({
      badge: 'Direct Invite QR',
      title: user.name,
      subtitle: `@${user.username}${user.privacy?.hidePhoneNumber ? ' · Mobile number hidden' : ` · ${user.phone}`}`,
      value: link,
      link,
    });
  };

  return (
    <>
      {/* Desktop Top Floating Command Dock — Completely replaces the WhatsApp/Telegram left icon rail */}
      <header className="hidden h-[62px] shrink-0 items-center justify-between gap-4 px-3 pt-2 md:flex">
        {/* Brand Identity */}
        <button
          onClick={() => setActiveTab('chats')}
          className="flex items-center gap-2.5 rounded-2xl border border-paper-line/80 bg-[#FCF9F4]/90 px-3 py-1.5 shadow-soft backdrop-blur transition hover:border-brand-300 dark:border-paper-darkLine dark:bg-[#181614]/90"
        >
          <BrandMark size={30} />
          <div className="text-left leading-none">
            <div className="font-display text-[17px] font-semibold tracking-tight text-[#1D1916] dark:text-[#F4EEE4]">
              Samvaad
            </div>
            <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-brand-600 dark:text-brand-400">
              Dialogue Studio
            </div>
          </div>
        </button>

        {/* Centered Floating Pill Switcher */}
        <nav className="flex items-center gap-1 rounded-[22px] border border-paper-line/90 bg-[#FCF9F4]/95 p-1.5 shadow-folio backdrop-blur dark:border-paper-darkLine dark:bg-[#181614]/95">
          {items.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-2 rounded-[16px] px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-[#1D1916] text-[#FCF9F4] shadow-soft dark:bg-brand-600 dark:text-white'
                    : 'text-stone-600 hover:bg-paper-soft hover:text-[#1D1916] dark:text-stone-400 dark:hover:bg-paper-darkSoft dark:hover:text-[#F4EEE4]'
                }`}
              >
                <item.icon className="h-[15px] w-[15px]" strokeWidth={active ? 2.2 : 1.9} />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className={`flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold text-white ${
                      item.badgeTone === 'danger' ? 'bg-rose-600' : 'bg-brand-600 dark:bg-[#1D1916]'
                    }`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
                {item.dot && !item.badge && (
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Quick Controls */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-paper-line/80 bg-[#FCF9F4]/90 p-1.5 shadow-soft backdrop-blur dark:border-paper-darkLine dark:bg-[#181614]/90">
          <button
            onClick={openMyQr}
            title="My QR & Invite Link"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-600 transition hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft dark:hover:text-brand-300"
          >
            <QrCode className="h-4 w-4" />
          </button>
          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-600 transition hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft dark:hover:text-brand-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            title={`${user?.name} (@${user?.username})`}
            className="ml-0.5 flex items-center gap-2 rounded-xl pl-0.5 pr-2 py-0.5 transition hover:bg-paper-soft dark:hover:bg-paper-darkSoft"
          >
            <Avatar name={user?.name} color={user?.avatarColor} url={user?.avatarUrl} size={28} online />
            <span className="hidden font-mono text-[11px] font-medium text-stone-600 dark:text-stone-300 lg:inline">
              @{user?.username}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Floating Bottom Pill Dock */}
      <nav className="fixed bottom-3 left-3 right-3 z-30 flex h-[60px] items-center justify-around rounded-[24px] border border-paper-line bg-[#FCF9F4]/95 px-2 shadow-float backdrop-blur dark:border-paper-darkLine dark:bg-[#181614]/95 md:hidden">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
                active
                  ? 'bg-[#1D1916] text-[#FCF9F4] dark:bg-brand-600 dark:text-white'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <div className="relative">
                <item.icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.9} />
                {item.badge > 0 && (
                  <span
                    className={`absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold text-white ${
                      item.badgeTone === 'danger' ? 'bg-rose-600' : 'bg-brand-600'
                    }`}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                {item.dot && !item.badge && (
                  <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-brand-500" />
                )}
              </div>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
