import React from 'react';
import { AppProvider, useApp } from './store/AppContext.jsx';
import { AuthScreen, BrandMark } from './components/auth/AuthScreen.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { ToastHost } from './components/common/ToastHost.jsx';

function Root() {
  const { user, booting } = useApp();

  if (booting) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#F5F4EF] dark:bg-[#0C1116]">
        <BrandMark size={52} />
        <p className="text-xs font-semibold tracking-wide text-slate-400">Loading Aaj-Kal…</p>
      </div>
    );
  }

  return user ? (
    <AppShell />
  ) : (
    <>
      <AuthScreen />
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}
