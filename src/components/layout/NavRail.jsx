import React from 'react';
import { MessageSquare, Phone, Disc, Users, Settings, Moon, Sun, QrCode } from 'lucide-react';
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
    { id: 'chats', label: 'Chats', icon: MessageSquare, badge: unreadChatsTotal },
    { id: 'calls', label: 'Calls', icon: Phone, badge: missedCallsCount, badgeTone: 'danger' },
    { id: 'updates', label: 'Updates', icon: Disc, dot: hasNewStatus },
    { id: 'communities', label: 'Communities', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const openMyQr = () => {
    if (!user) return;
    const link = getInviteUrl('user', user.inviteToken);
    setQrModal({
      badge: 'Direct Chat QR',
      title: user.name,
      subtitle: `@${user.username}${user.privacy?.hidePhoneNumber ? ' · Mobile number hidden' : ` · ${user.phone}`}`,
      value: link,
      link,
    });
  };

  return (
    <>
      {/* Desktop Left Icon Rail */}
      <aside className="hidden h-full w-[72px] shrink-0 flex-col items-center justify-between border-r border-slate-200/80 bg-[#FAF9F6] py-4 dark:border-slate-800/90 dark:bg-[#0F151C] md:flex">
        <div className="flex flex-col items-center gap-5">
          <button onClick={() => setActiveTab('chats')} title="Aaj-Kal" className="transition hover:scale-105">
            <BrandMark size={40} />
          </button>

          <nav className="flex flex-col items-center gap-1.5">
            {items.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`group relative flex h-12 w-12 flex-col items-center justify-center rounded-2xl transition ${
                    active
                      ? 'bg-brand-600 text-white shadow-soft dark:bg-teal-500/20 dark:text-teal-300'
                      : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-white'
                  }`}
                >
                  <item.icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.25 : 1.9} />
                  {item.badge > 0 && (
                    <span
                      className={`absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
                        item.badgeTone === 'danger' ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                  {item.dot && !item.badge && (
                    <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-white dark:ring-[#0F151C]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            onClick={openMyQr}
            title="My QR Code & Invite Link"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <QrCode className="h-[19px] w-[19px]" />
          </button>
          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-[19px] w-[19px]" /> : <Moon className="h-[19px] w-[19px]" />}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            title={`${user?.name} (@${user?.username})`}
            className="mt-1 rounded-full transition hover:scale-105"
          >
            <Avatar name={user?.name} color={user?.avatarColor} url={user?.avatarUrl} size={36} online />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 px-2 backdrop-blur dark:border-slate-800 dark:bg-[#0F151C]/95 md:hidden">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition ${
                active ? 'text-brand-600 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <div className="relative">
                <item.icon className="h-5 w-5" strokeWidth={active ? 2.3 : 1.9} />
                {item.badge > 0 && (
                  <span
                    className={`absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white ${
                      item.badgeTone === 'danger' ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                {item.dot && !item.badge && (
                  <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-brand-500" />
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
