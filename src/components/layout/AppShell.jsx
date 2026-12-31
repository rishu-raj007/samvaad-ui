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
    <div className="flex h-full w-full overflow-hidden bg-[#F5F4EF] dark:bg-[#0C1116]">
      <NavRail />
      <main className="flex h-full min-w-0 flex-1 overflow-hidden">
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
