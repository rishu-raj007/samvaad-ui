import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  MonitorUp,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { formatDuration } from '../../utils/format.js';

export function CallOverlay() {
  const {
    callState,
    acceptIncomingCall,
    declineIncomingCall,
    hangupCall,
    toggleCallMute,
    toggleCallCam,
    toggleScreenShare,
  } = useApp();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!callState?.startedAt) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - callState.startedAt) / 1000));
    }, 500);
    return () => clearInterval(timer);
  }, [callState?.startedAt]);

  useEffect(() => {
    if (localVideoRef.current && callState?.localStream) {
      localVideoRef.current.srcObject = callState.localStream;
    }
  }, [callState?.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && callState?.remoteStream) {
      remoteVideoRef.current.srcObject = callState.remoteStream;
    }
  }, [callState?.remoteStream]);

  if (!callState) return null;

  const isIncoming = callState.phase === 'incoming';
  const title = callState.isGroup ? 'Group Call Room' : callState.peer?.name || 'Calling…';
  const subtitle = isIncoming
    ? `Incoming ${callState.callType} call…`
    : callState.phase === 'connected'
      ? `${formatDuration(elapsed)} · Connected${callState.screenSharing ? ' · Sharing screen' : ''}`
      : `Ringing ${callState.callType} call…`;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-between bg-gradient-to-br from-[#1B120E] via-[#2B1810] to-[#110F18] p-6 text-[#F8F3EA] backdrop-blur-xl">
      {/* Top status */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-200">
          {callState.isGroup ? <Users className="h-3.5 w-3.5" /> : callState.callType === 'video' ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          Samvaad WebRTC {callState.isGroup ? 'Group Room' : 'Encrypted Signaling'}
        </span>
      </div>

      {/* Stage */}
      <div className="relative flex w-full max-w-4xl flex-1 items-center justify-center py-6">
        {callState.remoteStream && callState.callType === 'video' ? (
          <video ref={remoteVideoRef} autoPlay playsInline className="h-full max-h-[65vh] w-full rounded-3xl bg-black/50 object-cover shadow-2xl" />
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className={callState.phase !== 'connected' ? 'animate-pulse rounded-[36px] ring-4 ring-brand-400/50 ring-offset-8 ring-offset-transparent' : ''}>
              <Avatar
                name={title}
                color={callState.peer?.avatarColor || '#C2410C'}
                size={120}
                icon={callState.isGroup ? <Users className="h-12 w-12" /> : null}
              />
            </div>
            <h2 className="mt-6 text-2xl font-extrabold tracking-tight">{title}</h2>
            <p className="mt-1.5 text-sm text-amber-200/80 tabular-nums">{subtitle}</p>
          </div>
        )}

        {/* Local video PIP */}
        {callState.localStream && callState.callType === 'video' && !callState.camOff && (
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="absolute bottom-8 right-4 h-36 w-28 rounded-2xl border-2 border-white/25 object-cover shadow-2xl sm:h-44 sm:w-32"
          />
        )}
      </div>

      {/* Controls */}
      {isIncoming ? (
        <div className="flex items-center gap-8">
          <button
            onClick={declineIncomingCall}
            className="flex flex-col items-center gap-2 text-xs font-semibold text-rose-200"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-white shadow-xl transition hover:scale-105 hover:bg-rose-700">
              <PhoneOff className="h-7 w-7" />
            </span>
            Decline
          </button>
          <button
            onClick={acceptIncomingCall}
            className="flex flex-col items-center gap-2 text-xs font-semibold text-emerald-200"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl transition hover:scale-105 hover:bg-emerald-600">
              {callState.callType === 'video' ? <Video className="h-7 w-7" /> : <Phone className="h-7 w-7" />}
            </span>
            Accept
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-full bg-white/10 px-5 py-3 backdrop-blur-md">
          <button
            onClick={toggleCallMute}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${callState.muted ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'}`}
            title="Mute / Unmute"
          >
            {callState.muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>
          <button
            onClick={toggleCallCam}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${callState.camOff ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'}`}
            title="Toggle Camera"
          >
            {callState.camOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
          </button>
          <button
            onClick={toggleScreenShare}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${callState.screenSharing ? 'bg-brand-400 text-slate-900' : 'bg-white/15 hover:bg-white/25'}`}
            title="Share Screen"
          >
            <MonitorUp className="h-5 w-5" />
          </button>
          <button
            onClick={hangupCall}
            className="flex h-12 w-14 items-center justify-center rounded-full bg-rose-600 text-white transition hover:bg-rose-700"
            title="End Call"
          >
            <PhoneOff className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
