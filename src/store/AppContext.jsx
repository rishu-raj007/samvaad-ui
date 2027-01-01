import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, clearTokens, getAccessToken, setTokens } from '../services/api.js';
import { connectSocket, disconnectSocket } from '../services/socket.js';
import {
  createPeerConnection,
  getLocalMedia,
  getScreenShareStream,
  startRingtone,
  stopRingtone,
} from '../services/webrtc.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [booting, setBooting] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('samvaad_theme') || 'light');

  // Navigation: 'chats' | 'calls' | 'updates' | 'communities' | 'settings'
  const [activeTab, setActiveTab] = useState('chats');
  const [updatesSubTab, setUpdatesSubTab] = useState('status'); // 'status' | 'channels'

  // Core data
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [pendingPeer, setPendingPeer] = useState(null); // For auto-create on first message!
  const [messagesByConv, setMessagesByConv] = useState({});
  const [typingByConv, setTypingByConv] = useState({}); // convId -> { userId, userName, mode }
  const [onlineIds, setOnlineIds] = useState(new Set());
  const [contacts, setContacts] = useState([]);
  const [broadcastLists, setBroadcastLists] = useState([]);
  const [statuses, setStatuses] = useState({ myStatuses: [], recent: [], viewed: [], muted: [] });
  const [channels, setChannels] = useState({ subscribed: [], discover: [] });
  const [communities, setCommunities] = useState([]);
  const [calls, setCalls] = useState([]);
  const [missedCallsCount, setMissedCallsCount] = useState(0);
  const [lockedUnlocked, setLockedUnlocked] = useState(false);

  // UI overlays
  const [toasts, setToasts] = useState([]);
  const [qrModal, setQrModal] = useState(null); // { title, subtitle, value, link, badge }
  const [mediaViewer, setMediaViewer] = useState(null); // { url, kind, name, viewOnce }
  const [forwardMessage, setForwardMessage] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);

  // Call state
  const [callState, setCallState] = useState(null);
  // { callId, phase: 'incoming'|'calling'|'connecting'|'connected', callType, isGroup, peer, peers, conversationId, muted, camOff, screenSharing, startedAt, localStream, remoteStream, note }
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const socketRef = useRef(null);
  const activeConvIdRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('samvaad_theme', theme);
  }, [theme]);

  const toast = useCallback((message, tone = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshConversations = useCallback(async () => {
    const data = await api('/api/chats');
    setConversations(data.conversations || []);
    return data.conversations || [];
  }, []);

  const refreshContacts = useCallback(async () => {
    const data = await api('/api/users/contacts');
    setContacts(data.contacts || []);
  }, []);

  const refreshBroadcasts = useCallback(async () => {
    const data = await api('/api/chats/broadcasts/all');
    setBroadcastLists(data.broadcastLists || []);
  }, []);

  const refreshStatuses = useCallback(async () => {
    const data = await api('/api/updates/statuses');
    setStatuses(data);
  }, []);

  const refreshChannels = useCallback(async (q = '', category = '') => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    const data = await api(`/api/updates/channels?${params.toString()}`);
    setChannels(data);
  }, []);

  const refreshCommunities = useCallback(async () => {
    const data = await api('/api/communities');
    setCommunities(data.communities || []);
  }, []);

  const refreshCalls = useCallback(async () => {
    const data = await api('/api/calls');
    setCalls(data.calls || []);
    setMissedCallsCount(data.missedCount || 0);
  }, []);

  const loadMessages = useCallback(async (convId) => {
    if (!convId) return;
    const data = await api(`/api/messages/conversation/${convId}`);
    setMessagesByConv((prev) => ({ ...prev, [convId]: data.messages || [] }));
    socketRef.current?.emit('conv:join', convId);
    setConversations((prev) => prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c)));
  }, []);

  const cleanupCallMedia = useCallback(() => {
    stopRingtone();
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    pendingOfferRef.current = null;
    pendingCandidatesRef.current = [];
  }, []);

  const hydrateAll = useCallback(async () => {
    await Promise.allSettled([
      refreshConversations(),
      refreshContacts(),
      refreshBroadcasts(),
      refreshStatuses(),
      refreshChannels(),
      refreshCommunities(),
      refreshCalls(),
    ]);
  }, [refreshConversations, refreshContacts, refreshBroadcasts, refreshStatuses, refreshChannels, refreshCommunities, refreshCalls]);

  // Attach Socket.IO listeners when authenticated
  useEffect(() => {
    if (!user) {
      disconnectSocket();
      socketRef.current = null;
      return;
    }

    const socket = connectSocket();
    socketRef.current = socket;
    if (!socket) return;

    const onPresenceSnapshot = ({ onlineUserIds }) => setOnlineIds(new Set(onlineUserIds || []));
    const onPresenceUpdate = ({ userId, online }) => {
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(userId);
        else next.delete(userId);
        return next;
      });
    };

    const onMessageNew = (msg) => {
      setMessagesByConv((prev) => {
        const curr = prev[msg.conversationId] || [];
        if (curr.some((m) => m._id === msg._id)) return prev;
        return { ...prev, [msg.conversationId]: [...curr, msg] };
      });
      refreshConversations();
    };

    const onMessageUpdated = (msg) => {
      setMessagesByConv((prev) => {
        const curr = prev[msg.conversationId] || [];
        return { ...prev, [msg.conversationId]: curr.map((m) => (m._id === msg._id ? msg : m)) };
      });
      refreshConversations();
    };

    const onMessageRead = ({ conversationId, readerId, messageIds }) => {
      setMessagesByConv((prev) => {
        const curr = prev[conversationId] || [];
        const idSet = new Set(messageIds);
        return {
          ...prev,
          [conversationId]: curr.map((m) =>
            idSet.has(m._id)
              ? { ...m, readBy: Array.from(new Set([...(m.readBy || []), readerId])) }
              : m
          ),
        };
      });
    };

    const onConversationCreated = (conv) => {
      socket.emit('conv:join', conv._id);
      refreshConversations();
    };

    const onConversationUpdated = () => {
      refreshConversations();
    };

    const onTypingUpdate = ({ conversationId, userId, userName, mode, active }) => {
      if (userId === userRef.current?._id) return;
      setTypingByConv((prev) => {
        const next = { ...prev };
        if (active) next[conversationId] = { userId, userName, mode };
        else delete next[conversationId];
        return next;
      });
    };

    const onStatusNew = () => refreshStatuses();
    const onChannelEvent = () => refreshChannels();

    // WebRTC signaling handlers
    const onCallInitiated = ({ callId, targets, callType, isGroup, conversationId }) => {
      setCallState((prev) => (prev ? { ...prev, callId, targets, callType, isGroup, conversationId } : prev));
    };

    const onCallIncoming = ({ callId, caller, callType, isGroup, conversationId, participants }) => {
      startRingtone();
      setCallState({
        callId,
        phase: 'incoming',
        callType,
        isGroup,
        peer: caller,
        participants: participants || [],
        conversationId,
        muted: false,
        camOff: callType !== 'video',
        screenSharing: false,
        startedAt: null,
        localStream: null,
        remoteStream: null,
      });
    };

    const onCallSilenced = ({ caller, callType }) => {
      toast(`Silenced unknown ${callType} caller: ${caller?.name || 'Unknown'}`, 'info');
      refreshCalls();
    };

    const onCallAccepted = async ({ callId, byUserId }) => {
      stopRingtone();
      const pc = pcRef.current;
      if (pc) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:offer', { callId, toUserId: byUserId, offer });
        } catch {}
      }
      setCallState((prev) =>
        prev ? { ...prev, phase: 'connected', startedAt: prev.startedAt || Date.now() } : prev
      );
    };

    const onCallOffer = async ({ callId, fromUserId, offer }) => {
      if (pcRef.current) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pcRef.current.createAnswer();
          await pcRef.current.setLocalDescription(answer);
          socket.emit('call:answer', { callId, toUserId: fromUserId, answer });
          for (const cand of pendingCandidatesRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          pendingCandidatesRef.current = [];
        } catch {}
      } else {
        pendingOfferRef.current = { callId, fromUserId, offer };
      }
    };

    const onCallAnswer = async ({ answer }) => {
      if (pcRef.current && answer) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          for (const cand of pendingCandidatesRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          pendingCandidatesRef.current = [];
        } catch {}
      }
    };

    const onCallIce = async ({ candidate }) => {
      if (!candidate) return;
      if (pcRef.current && pcRef.current.remoteDescription) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onCallDeclined = ({ reason }) => {
      cleanupCallMedia();
      setCallState(null);
      toast(reason === 'silenced' ? 'Recipient silenced unknown callers' : 'Call declined', 'info');
      refreshCalls();
    };

    const onCallEnded = () => {
      cleanupCallMedia();
      setCallState(null);
      toast('Call ended', 'info');
      refreshCalls();
    };

    socket.on('presence:snapshot', onPresenceSnapshot);
    socket.on('presence:update', onPresenceUpdate);
    socket.on('message:new', onMessageNew);
    socket.on('message:updated', onMessageUpdated);
    socket.on('message:read', onMessageRead);
    socket.on('conversation:created', onConversationCreated);
    socket.on('conversation:updated', onConversationUpdated);
    socket.on('typing:update', onTypingUpdate);
    socket.on('status:new', onStatusNew);
    socket.on('channel:post', onChannelEvent);
    socket.on('channel:updated', onChannelEvent);
    socket.on('call:initiated', onCallInitiated);
    socket.on('call:incoming', onCallIncoming);
    socket.on('call:silenced', onCallSilenced);
    socket.on('call:accepted', onCallAccepted);
    socket.on('call:offer', onCallOffer);
    socket.on('call:answer', onCallAnswer);
    socket.on('call:ice-candidate', onCallIce);
    socket.on('call:declined', onCallDeclined);
    socket.on('call:ended', onCallEnded);

    return () => {
      socket.off('presence:snapshot', onPresenceSnapshot);
      socket.off('presence:update', onPresenceUpdate);
      socket.off('message:new', onMessageNew);
      socket.off('message:updated', onMessageUpdated);
      socket.off('message:read', onMessageRead);
      socket.off('conversation:created', onConversationCreated);
      socket.off('conversation:updated', onConversationUpdated);
      socket.off('typing:update', onTypingUpdate);
      socket.off('status:new', onStatusNew);
      socket.off('channel:post', onChannelEvent);
      socket.off('channel:updated', onChannelEvent);
      socket.off('call:initiated', onCallInitiated);
      socket.off('call:incoming', onCallIncoming);
      socket.off('call:silenced', onCallSilenced);
      socket.off('call:accepted', onCallAccepted);
      socket.off('call:offer', onCallOffer);
      socket.off('call:answer', onCallAnswer);
      socket.off('call:ice-candidate', onCallIce);
      socket.off('call:declined', onCallDeclined);
      socket.off('call:ended', onCallEnded);
    };
  }, [user, refreshConversations, refreshStatuses, refreshChannels, refreshCalls, cleanupCallMedia, toast]);

  // Boot session
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setBooting(false);
      return;
    }
    api('/api/auth/me')
      .then(async (data) => {
        setUser(data.user);
        setSessionId(data.sessionId);
        await hydrateAll();
      })
      .catch(() => {
        clearTokens();
      })
      .finally(() => setBooting(false));
  }, [hydrateAll]);

  // Handle invite deep link (?invite=user:token | channel:token | community:token)
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const inv = params.get('invite');
    if (!inv) return;
    const [kind, token] = inv.split(':');
    if (!kind || !token) return;
    window.history.replaceState({}, '', '/');

    if (kind === 'user') {
      api(`/api/users/invite/${token}`)
        .then(({ user: peer }) => {
          startDirectChatWith(peer);
          toast(`Opened direct chat with @${peer.username}`, 'success');
        })
        .catch((e) => toast(e.message, 'error'));
    } else if (kind === 'channel') {
      api(`/api/updates/channels/invite/${token}`)
        .then(() => {
          setActiveTab('updates');
          setUpdatesSubTab('channels');
          toast('Channel invite opened', 'info');
        })
        .catch((e) => toast(e.message, 'error'));
    } else if (kind === 'community') {
      api(`/api/communities/invite/${token}`)
        .then(() => {
          setActiveTab('communities');
          toast('Community invite opened', 'info');
        })
        .catch((e) => toast(e.message, 'error'));
    }
  }, [user]);

  const login = useCallback(async (payload) => {
    const data = await api('/api/auth/login', { method: 'POST', body: payload });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setSessionId(data.sessionId);
    setActiveConvId(null);
    setPendingPeer(null);
    setMessagesByConv({});
    await hydrateAll();
    toast(`Welcome back, ${data.user.name}`, 'success');
  }, [hydrateAll, toast]);

  const register = useCallback(async (payload) => {
    const data = await api('/api/auth/register', { method: 'POST', body: payload });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setSessionId(data.sessionId);
    setActiveConvId(null);
    setPendingPeer(null);
    setMessagesByConv({});
    await hydrateAll();
    toast(`Account @${data.user.username} created`, 'success');
  }, [hydrateAll, toast]);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {}
    clearTokens();
    disconnectSocket();
    cleanupCallMedia();
    setUser(null);
    setSessionId(null);
    setConversations([]);
    setActiveConvId(null);
    setPendingPeer(null);
    setMessagesByConv({});
    setCallState(null);
    setLockedUnlocked(false);
  }, [cleanupCallMedia]);

  const openConversation = useCallback(async (convId) => {
    setPendingPeer(null);
    setActiveConvId(convId);
    setActiveTab('chats');
    await loadMessages(convId);
  }, [loadMessages]);

  // Direct chat without creating empty thread until first message is sent
  const startDirectChatWith = useCallback(async (peerUser) => {
    if (!peerUser) return;
    if (peerUser._id === userRef.current?._id) {
      const self = conversations.find((c) => c.type === 'self');
      if (self) return openConversation(self._id);
    }
    const res = await api(`/api/chats/direct-with/${peerUser._id}`);
    if (res.conversation) {
      await openConversation(res.conversation._id);
    } else {
      setActiveConvId(null);
      setPendingPeer(peerUser);
      setActiveTab('chats');
    }
  }, [conversations, openConversation]);

  const sendMessage = useCallback(async (payload) => {
    const targetConvId = payload.conversationId ?? activeConvIdRef.current;
    const reqBody = {
      ...payload,
      conversationId: targetConvId || undefined,
      recipientUserId: !targetConvId ? pendingPeer?._id : undefined,
    };
    const res = await api('/api/messages', { method: 'POST', body: reqBody });
    const convId = res.conversation._id;
    setMessagesByConv((prev) => {
      const curr = prev[convId] || [];
      if (curr.some((m) => m._id === res.message._id)) return prev;
      return { ...prev, [convId]: [...curr, res.message] };
    });
    if (res.createdConversation || !targetConvId) {
      setPendingPeer(null);
      setActiveConvId(convId);
      socketRef.current?.emit('conv:join', convId);
    }
    await refreshConversations();
    return res;
  }, [pendingPeer, refreshConversations]);

  // ==============================
  // WebRTC Call Control Actions
  // ==============================
  const startCall = useCallback(async ({ peer, callType = 'audio', isGroup = false, conversationId = null, targetUserIds = [] }) => {
    const socket = socketRef.current;
    if (!socket) return toast('Realtime connection offline', 'error');

    const localStream = await getLocalMedia(callType);
    localStreamRef.current = localStream;

    const targetId = peer?._id || targetUserIds[0];
    const pc = createPeerConnection({
      onIceCandidate: (candidate) => {
        if (targetId) socket.emit('call:ice-candidate', { callId: callState?.callId, toUserId: targetId, candidate });
      },
      onTrack: (remoteStream) => {
        setCallState((prev) => (prev ? { ...prev, remoteStream } : prev));
      },
    });
    if (localStream) {
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    }
    pcRef.current = pc;

    setCallState({
      callId: null,
      phase: 'calling',
      callType,
      isGroup,
      peer,
      targets: isGroup ? targetUserIds : [peer._id],
      conversationId,
      muted: false,
      camOff: callType !== 'video',
      screenSharing: false,
      startedAt: null,
      localStream,
      remoteStream: null,
    });

    socket.emit('call:invite', {
      toUserId: peer?._id,
      targetUserIds,
      callType,
      isGroup,
      conversationId,
    });
  }, [toast, callState?.callId]);

  const acceptIncomingCall = useCallback(async () => {
    if (!callState) return;
    stopRingtone();
    const socket = socketRef.current;
    const localStream = await getLocalMedia(callState.callType);
    localStreamRef.current = localStream;

    const pc = createPeerConnection({
      onIceCandidate: (candidate) => {
        socket?.emit('call:ice-candidate', { callId: callState.callId, toUserId: callState.peer._id, candidate });
      },
      onTrack: (remoteStream) => {
        setCallState((prev) => (prev ? { ...prev, remoteStream } : prev));
      },
    });
    if (localStream) localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    pcRef.current = pc;

    socket?.emit('call:accept', { callId: callState.callId, toUserId: callState.peer._id });

    if (pendingOfferRef.current?.offer) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket?.emit('call:answer', { callId: callState.callId, toUserId: callState.peer._id, answer });
      } catch {}
      pendingOfferRef.current = null;
    }

    setCallState((prev) => (prev ? { ...prev, phase: 'connected', startedAt: Date.now(), localStream } : prev));
  }, [callState]);

  const declineIncomingCall = useCallback(() => {
    if (!callState) return;
    stopRingtone();
    socketRef.current?.emit('call:decline', { callId: callState.callId, toUserId: callState.peer?._id, reason: 'declined' });
    cleanupCallMedia();
    setCallState(null);
    refreshCalls();
  }, [callState, cleanupCallMedia, refreshCalls]);

  const hangupCall = useCallback(() => {
    if (!callState) return;
    socketRef.current?.emit('call:hangup', {
      callId: callState.callId,
      targetUserIds: callState.targets || (callState.peer ? [callState.peer._id] : []),
    });
    cleanupCallMedia();
    setCallState(null);
    refreshCalls();
  }, [callState, cleanupCallMedia, refreshCalls]);

  const toggleCallMute = useCallback(() => {
    setCallState((prev) => {
      if (!prev) return prev;
      const nextMuted = !prev.muted;
      localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !nextMuted; });
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const toggleCallCam = useCallback(() => {
    setCallState((prev) => {
      if (!prev) return prev;
      const nextCamOff = !prev.camOff;
      localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !nextCamOff; });
      return { ...prev, camOff: nextCamOff };
    });
  }, []);

  const toggleScreenShare = useCallback(async () => {
    if (!callState) return;
    if (callState.screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) await sender.replaceTrack(camTrack).catch(() => {});
      setCallState((prev) => (prev ? { ...prev, screenSharing: false } : prev));
      return;
    }
    const stream = await getScreenShareStream();
    if (!stream) return toast('Screen sharing cancelled or unavailable', 'info');
    screenStreamRef.current = stream;
    const screenTrack = stream.getVideoTracks()[0];
    const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
    if (sender) await sender.replaceTrack(screenTrack).catch(() => {});
    screenTrack.onended = () => {
      setCallState((prev) => (prev ? { ...prev, screenSharing: false } : prev));
    };
    setCallState((prev) => (prev ? { ...prev, screenSharing: true } : prev));
  }, [callState, toast]);

  const unreadChatsTotal = conversations.reduce(
    (sum, c) => sum + (!c.prefs?.archived && !c.inUnknownInbox ? c.unreadCount || 0 : 0),
    0
  );
  const unknownInboxCount = conversations.filter((c) => c.inUnknownInbox).length;

  const value = {
    user,
    setUser,
    sessionId,
    booting,
    theme,
    setTheme,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    activeTab,
    setActiveTab,
    updatesSubTab,
    setUpdatesSubTab,
    conversations,
    activeConvId,
    setActiveConvId,
    pendingPeer,
    setPendingPeer,
    messagesByConv,
    setMessagesByConv,
    typingByConv,
    onlineIds,
    contacts,
    broadcastLists,
    statuses,
    channels,
    communities,
    calls,
    missedCallsCount,
    unreadChatsTotal,
    unknownInboxCount,
    lockedUnlocked,
    setLockedUnlocked,
    toasts,
    toast,
    qrModal,
    setQrModal,
    mediaViewer,
    setMediaViewer,
    forwardMessage,
    setForwardMessage,
    infoOpen,
    setInfoOpen,
    callState,
    socket: socketRef.current,
    login,
    register,
    logout,
    refreshConversations,
    refreshContacts,
    refreshBroadcasts,
    refreshStatuses,
    refreshChannels,
    refreshCommunities,
    refreshCalls,
    loadMessages,
    openConversation,
    startDirectChatWith,
    sendMessage,
    startCall,
    acceptIncomingCall,
    declineIncomingCall,
    hangupCall,
    toggleCallMute,
    toggleCallCam,
    toggleScreenShare,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
