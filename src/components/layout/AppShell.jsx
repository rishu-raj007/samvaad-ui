import React from 'react';
import { useApp } from '../../store/AppContext.jsx';
import { NavRail } from './NavRail.jsx';
import { ChatsView } from '../chats/ChatsView.jsx';
import { CallsView } from '../calls/CallsView.jsx';
import { UpdatesView } from '../updates/UpdatesView.jsx';
import { CommunitiesView } from '../communities/CommunitiesView.jsx';
import { SettingsView } from '../settings/SettingsView.jsx';
import { CallOverlay } from '../calls/CallOverlay.jsx';
import { QrCodeModal } from '../common/QrCodeModal.jsx';
import { MediaViewer } from '../common/MediaViewer.jsx';
import { ToastHost } from '../common/ToastHost.jsx';

export function AppShell() {
  const { activeTab } = useApp();

  return (
    <div className="studio-desk flex h-full w-full flex-col overflow-hidden">
      <NavRail />
      <main className="flex min-h-0 flex-1 overflow-hidden p-0 md:gap-3 md:p-3">
        {activeTab === 'chats' && <ChatsView />}
        {activeTab === 'calls' && <CallsView />}
        {activeTab === 'updates' && <UpdatesView />}
        {activeTab === 'communities' && <CommunitiesView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>
      <CallOverlay />
      <QrCodeModal />
      <MediaViewer />
      <ToastHost />
    </div>
  );
}
