const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export function createPeerConnection({ onIceCandidate, onTrack, onConnectionStateChange }) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  pc.onicecandidate = (e) => {
    if (e.candidate && onIceCandidate) onIceCandidate(e.candidate);
  };
  pc.ontrack = (e) => {
    if (e.streams?.[0] && onTrack) onTrack(e.streams[0]);
  };
  pc.onconnectionstatechange = () => {
    if (onConnectionStateChange) onConnectionStateChange(pc.connectionState);
  };
  return pc;
}

export async function getLocalMedia(callType = 'audio') {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
  } catch {
    // Graceful fallback if camera/mic unavailable on device
    return null;
  }
}

export async function getScreenShareStream() {
  try {
    return await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  } catch {
    return null;
  }
}

// Gentle Web Audio API ringtone synthesizer (no external audio assets needed)
let ringCtx = null;
let ringTimer = null;

export function startRingtone() {
  stopRingtone();
  try {
    ringCtx = new (window.AudioContext || window.webkitAudioContext)();
    const chime = () => {
      if (!ringCtx) return;
      const now = ringCtx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ringCtx.createOscillator();
        const gain = ringCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.001, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.45);
        osc.connect(gain);
        gain.connect(ringCtx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.5);
      });
    };
    chime();
    ringTimer = setInterval(chime, 2200);
  } catch {}
}

export function stopRingtone() {
  if (ringTimer) {
    clearInterval(ringTimer);
    ringTimer = null;
  }
  if (ringCtx) {
    ringCtx.close().catch(() => {});
    ringCtx = null;
  }
}
