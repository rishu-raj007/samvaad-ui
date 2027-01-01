import React from 'react';
import { AppProvider, useApp } from './store/AppContext.jsx';
import { AuthScreen, BrandMark } from './components/auth/AuthScreen.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { ToastHost } from './components/common/ToastHost.jsx';

function Root() {
  const { user, booting } = useApp();

  if (booting) {
    return (
      <div className="studio-desk flex h-full w-full flex-col items-center justify-center gap-4">
        <BrandMark size={56} />
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-stone-500">Opening Samvaad…</p>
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
