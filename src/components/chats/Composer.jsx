import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Contact,
  EyeOff,
  FileText,
  Image,
  MapPin,
  Mic,
  Paperclip,
  Send,
  Smile,
  Square,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext.jsx';
import { api } from '../../services/api.js';
import { EMOJI_GROUPS, GIF_LIBRARY, STICKER_PACK } from '../../utils/stickers.js';
import { buildDemoWaveform, formatDuration } from '../../utils/format.js';

export function Composer({ conversation, replyTo, editingMsg, onCancelReply, onCancelEdit, onSent, disabledReason }) {
  const { sendMessage, socket, contacts, toast } = useApp();
  const [text, setText] = useState('');
  const [pickerTab, setPickerTab] = useState(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [viewOnce, setViewOnce] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const draftTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollMulti, setPollMulti] = useState(false);

  const [locLabel, setLocLabel] = useState('Mumbai, Maharashtra');
  const [locIsLive, setLocIsLive] = useState(false);

  useEffect(() => {
    if (editingMsg) setText(editingMsg.text || '');
    else setText(conversation?.prefs?.draft || '');
  }, [conversation?._id, editingMsg?._id]);

  const updateDraft = (val) => {
    setText(val);
    if (editingMsg || !conversation?._id) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      api(`/api/chats/${conversation._id}/prefs`, { method: 'PATCH', body: { draft: val } }).catch(() => {});
    }, 650);

    if (socket && conversation?._id) {
      socket.emit('typing:start', { conversationId: conversation._id, mode: 'typing' });
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { conversationId: conversation._id });
      }, 1800);
    }
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    socket?.emit('typing:stop', { conversationId: conversation?._id });

    try {
      if (editingMsg) {
        await api(`/api/messages/${editingMsg._id}`, { method: 'PATCH', body: { text: trimmed } });
        onCancelEdit();
        setText('');
        return;
      }
      await sendMessage({ kind: 'text', text: trimmed, replyToId: replyTo?._id || null });
      setText('');
      onCancelReply();
      onSent?.();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachOpen(false);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const uploaded = await api('/api/messages/upload', { method: 'POST', body: fd, isFormData: true });
      await sendMessage({
        kind: uploaded.kind,
        text: uploaded.kind === 'document' ? uploaded.name : '',
        media: { url: uploaded.url, name: uploaded.name, mimeType: uploaded.mimeType, size: uploaded.size },
        viewOnce: viewOnce && (uploaded.kind === 'image' || uploaded.kind === 'video'),
        replyToId: replyTo?._id || null,
      });
      setViewOnce(false);
      onCancelReply();
      onSent?.();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const startRecording = async () => {
    setRecordSec(0);
    setRecording(true);
    socket?.emit('typing:start', { conversationId: conversation?._id, mode: 'recording' });
    recordTimerRef.current = setInterval(() => setRecordSec((s) => s + 1), 1000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => chunksRef.current.push(ev.data);
      mr.start();
      recorderRef.current = { mr, stream };
    } catch {
      recorderRef.current = null;
    }
  };

  const stopAndSendRecording = async () => {
    clearInterval(recordTimerRef.current);
    const dur = Math.max(1, recordSec);
    setRecording(false);
    socket?.emit('typing:stop', { conversationId: conversation?._id });

    try {
      if (recorderRef.current?.mr) {
        const { mr, stream } = recorderRef.current;
        const blob = await new Promise((resolve) => {
          mr.onstop = () => resolve(new Blob(chunksRef.current, { type: 'audio/webm' }));
          mr.stop();
        });
        stream.getTracks().forEach((t) => t.stop());
        const fd = new FormData();
        fd.append('file', blob, `voice-${Date.now()}.webm`);
        const uploaded = await api('/api/messages/upload', { method: 'POST', body: fd, isFormData: true });
        await sendMessage({
          kind: 'voice',
          media: { url: uploaded.url, durationSec: dur, waveform: buildDemoWaveform() },
          viewOnce,
          replyToId: replyTo?._id || null,
        });
      } else {
        await sendMessage({
          kind: 'voice',
          media: { durationSec: dur, waveform: buildDemoWaveform() },
          viewOnce,
          replyToId: replyTo?._id || null,
        });
        toast('Sent voice memo (mic unavailable, simulated waveform)', 'info');
      }
      setViewOnce(false);
      onCancelReply();
      onSent?.();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const sendSticker = async (stk) => {
    setPickerTab(null);
    await sendMessage({ kind: 'sticker', media: { url: stk.url, label: stk.label }, replyToId: replyTo?._id || null });
    onCancelReply();
    onSent?.();
  };

  const sendGif = async (gif) => {
    setPickerTab(null);
    await sendMessage({ kind: 'gif', media: { gifId: gif.id, title: gif.title }, replyToId: replyTo?._id || null });
    onCancelReply();
    onSent?.();
  };

  const createPoll = async (e) => {
    e.preventDefault();
    const opts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || opts.length < 2) return toast('Enter a question and at least 2 options', 'error');
    await sendMessage({
      kind: 'poll',
      text: pollQuestion.trim(),
      poll: { question: pollQuestion.trim(), options: opts, multiSelect: pollMulti },
    });
    setPollOpen(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollMulti(false);
    onSent?.();
  };

  const shareLocation = async () => {
    setLocationOpen(false);
    const submit = async (lat, lng) => {
      await sendMessage({
        kind: 'location',
        text: locLabel,
        location: {
          lat,
          lng,
          label: locLabel || 'Shared location',
          isLive: locIsLive,
          expiresAt: locIsLive ? new Date(Date.now() + 3600 * 1000).toISOString() : null,
        },
      });
      onSent?.();
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => submit(pos.coords.latitude, pos.coords.longitude),
        () => submit(19.076 + (Math.random() - 0.5) * 0.02, 72.8777 + (Math.random() - 0.5) * 0.02),
        { timeout: 3000 }
      );
    } else {
      submit(19.076, 72.8777);
    }
  };

  if (disabledReason) {
    return (
      <div className="px-4 pb-4 pt-2">
        <div className="rounded-2xl border border-paper-line bg-paper-soft/70 px-4 py-3 text-center text-xs font-medium text-stone-500 dark:border-paper-darkLine dark:bg-paper-darkSoft dark:text-stone-400">
          {disabledReason}
        </div>
      </div>
    );
  }

  return (
    <div className="relative px-3 pb-3 pt-2 md:px-5 md:pb-4">
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />

      {/* Reply / Edit Strip */}
      {(replyTo || editingMsg) && (
        <div className="mb-2 flex items-center justify-between rounded-2xl border border-brand-200 border-l-4 border-l-brand-600 bg-brand-50/90 px-3.5 py-2 text-xs dark:border-brand-800 dark:bg-brand-900/25">
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              {editingMsg ? 'Editing note' : 'Replying to'}
            </div>
            <div className="truncate text-stone-700 dark:text-stone-300">
              {(editingMsg || replyTo)?.text || (editingMsg || replyTo)?.kind}
            </div>
          </div>
          <button onClick={() => (editingMsg ? onCancelEdit() : onCancelReply())} className="rounded-lg p-1 text-stone-400 hover:bg-stone-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Picker Drawer */}
      {pickerTab && (
        <div className="mb-2 max-h-64 overflow-y-auto rounded-3xl border border-paper-line bg-[#FCF9F4] p-3.5 shadow-float dark:border-paper-darkLine dark:bg-[#1E1B18]">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex gap-1">
              {['emoji', 'sticker', 'gif'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setPickerTab(tab)}
                  className={`rounded-xl px-3 py-1 text-xs font-semibold capitalize ${
                    pickerTab === tab ? 'bg-[#1D1916] text-white dark:bg-brand-600' : 'text-stone-500 hover:bg-paper-soft dark:hover:bg-paper-darkSoft'
                  }`}
                >
                  {tab}s
                </button>
              ))}
            </div>
            <button onClick={() => setPickerTab(null)} className="rounded-lg p-1 text-stone-400 hover:bg-paper-soft">
              <X className="h-4 w-4" />
            </button>
          </div>
          {pickerTab === 'emoji' && (
            <div className="space-y-2.5">
              {EMOJI_GROUPS.map((g) => (
                <div key={g.label}>
                  <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-stone-400">{g.label}</div>
                  <div className="grid grid-cols-9 gap-1">
                    {g.emojis.map((em) => (
                      <button key={em} onClick={() => updateDraft(text + em)} className="rounded-lg p-1 text-xl hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {pickerTab === 'sticker' && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {STICKER_PACK.map((stk) => (
                <button key={stk.id} onClick={() => sendSticker(stk)} className="rounded-xl p-1.5 transition hover:scale-105 hover:bg-paper-soft" title={stk.label}>
                  <img src={stk.url} alt={stk.label} className="mx-auto h-16 w-16" />
                </button>
              ))}
            </div>
          )}
          {pickerTab === 'gif' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {GIF_LIBRARY.map((gif) => (
                <button key={gif.id} onClick={() => sendGif(gif)} className={`flex h-20 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${gif.bg} text-white transition hover:scale-[1.02]`}>
                  <span className="text-2xl">{gif.emoji}</span>
                  <span className="font-mono text-[10px] font-bold tracking-wider">{gif.caption}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Attachments Popover */}
      {attachOpen && (
        <div className="absolute bottom-[78px] left-5 z-30 w-60 rounded-2xl border border-paper-line bg-[#FCF9F4] p-2 shadow-float dark:border-paper-darkLine dark:bg-[#1E1B18]">
          <button onClick={() => { fileInputRef.current.accept = 'image/*,video/*'; fileInputRef.current.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <Image className="h-4 w-4 text-brand-600" /> Photo or Video
          </button>
          <button onClick={() => { fileInputRef.current.accept = '.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.json,.zip'; fileInputRef.current.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <FileText className="h-4 w-4 text-ink-600" /> Document
          </button>
          <button onClick={() => { setAttachOpen(false); setLocationOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <MapPin className="h-4 w-4 text-rose-600" /> Static / Live Location
          </button>
          <button onClick={() => { setAttachOpen(false); setContactOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <Contact className="h-4 w-4 text-amber-600" /> Share Contact
          </button>
          <button onClick={() => { setAttachOpen(false); setPollOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <BarChart3 className="h-4 w-4 text-emerald-600" /> Create Ballot / Poll
          </button>
          <div className="my-1 border-t border-paper-line dark:border-paper-darkLine" />
          <label className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-paper-soft dark:hover:bg-paper-darkSoft">
            <span className="flex items-center gap-2"><EyeOff className="h-4 w-4 text-brand-600" /> View-once media</span>
            <input type="checkbox" checked={viewOnce} onChange={(e) => setViewOnce(e.target.checked)} className="accent-[#C2410C]" />
          </label>
        </div>
      )}

      {/* Floating Capsule Composer */}
      {recording ? (
        <div className="flex items-center justify-between rounded-[24px] border border-rose-300 bg-rose-50 px-5 py-3 shadow-float dark:border-rose-800 dark:bg-rose-950/50">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
            <span className="font-mono text-xs">Recording memo · {formatDuration(recordSec)}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                clearInterval(recordTimerRef.current);
                recorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
                setRecording(false);
                socket?.emit('typing:stop', { conversationId: conversation?._id });
              }}
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-white dark:text-stone-300"
            >
              Cancel
            </button>
            <button onClick={stopAndSendRecording} className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
              <Square className="h-3 w-3 fill-white" /> Send
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSend}
          className="flex items-end gap-2 rounded-[26px] border border-paper-line bg-[#FCF9F4] p-2 shadow-float dark:border-paper-darkLine dark:bg-[#1D1A17]"
        >
          <button
            type="button"
            onClick={() => { setPickerTab((p) => (p ? null : 'emoji')); setAttachOpen(false); }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-stone-500 transition hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft"
            title="Emoji, Stickers & GIFs"
          >
            <Smile className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => { setAttachOpen((v) => !v); setPickerTab(null); }}
            className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition ${
              viewOnce ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' : 'text-stone-500 hover:bg-paper-soft hover:text-brand-600 dark:text-stone-400 dark:hover:bg-paper-darkSoft'
            }`}
            title="Attach media, poll, location or contact"
          >
            <Paperclip className="h-5 w-5" />
            {viewOnce && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500" />}
          </button>

          <textarea
            rows={1}
            value={text}
            onChange={(e) => updateDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={viewOnce ? 'View-once armed — attach or type…' : 'Write a note to the dialogue…'}
            className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm outline-none placeholder:text-stone-400"
          />

          {text.trim() ? (
            <button
              type="submit"
              className="flex h-10 items-center gap-1.5 rounded-2xl bg-[#1D1916] px-4 text-xs font-semibold text-[#FCF9F4] transition hover:bg-brand-600 dark:bg-brand-600 dark:hover:bg-brand-500"
              title={editingMsg ? 'Save edit' : 'Send'}
            >
              <span>{editingMsg ? 'Save' : 'Send'}</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white transition hover:bg-brand-700"
              title="Record voice memo"
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </form>
      )}

      {/* Poll Modal */}
      {pollOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setPollOpen(false)}>
          <form onSubmit={createPoll} onClick={(e) => e.stopPropagation()} className="folio-card w-full max-w-md space-y-3 p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Create Ballot</h3>
              <button type="button" onClick={() => setPollOpen(false)} className="rounded-xl p-1 text-stone-400 hover:bg-paper-soft"><X className="h-5 w-5" /></button>
            </div>
            <input value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Ask a question…" className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-paper-darkLine dark:bg-paper-darkSoft" required />
            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <input key={idx} value={opt} onChange={(e) => setPollOptions((arr) => arr.map((v, i) => (i === idx ? e.target.value : v)))} placeholder={`Option ${idx + 1}`} className="w-full rounded-2xl border border-paper-line bg-paper-bg/40 px-3.5 py-2 text-sm outline-none focus:border-brand-600 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
              ))}
              {pollOptions.length < 6 && (
                <button type="button" onClick={() => setPollOptions((arr) => [...arr, ''])} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">+ Add option</button>
              )}
            </div>
            <label className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-300">
              <span>Allow multiple selections</span>
              <input type="checkbox" checked={pollMulti} onChange={(e) => setPollMulti(e.target.checked)} className="accent-[#C2410C]" />
            </label>
            <button type="submit" className="w-full rounded-2xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Post Ballot</button>
          </form>
        </div>
      )}

      {/* Location Modal */}
      {locationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setLocationOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="folio-card w-full max-w-sm space-y-3 p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Share Location</h3>
              <button onClick={() => setLocationOpen(false)} className="rounded-xl p-1 text-stone-400 hover:bg-paper-soft"><X className="h-5 w-5" /></button>
            </div>
            <input value={locLabel} onChange={(e) => setLocLabel(e.target.value)} placeholder="Location label" className="w-full rounded-2xl border border-paper-line bg-paper-bg/60 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-paper-darkLine dark:bg-paper-darkSoft" />
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-paper-line p-3 dark:border-paper-darkLine">
              <div>
                <div className="text-xs font-semibold">Share live location (1h)</div>
                <div className="text-[11px] text-stone-500">Updates in real time & stoppable anytime</div>
              </div>
              <input type="checkbox" checked={locIsLive} onChange={(e) => setLocIsLive(e.target.checked)} className="accent-[#C2410C]" />
            </label>
            <button onClick={shareLocation} className="w-full rounded-2xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              {locIsLive ? 'Share Live Location' : 'Share Pin'}
            </button>
          </div>
        </div>
      )}

      {/* Share Contact Modal */}
      {contactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1916]/60 p-4 backdrop-blur-sm" onClick={() => setContactOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="folio-card w-full max-w-sm space-y-3 p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Share Contact</h3>
              <button onClick={() => setContactOpen(false)} className="rounded-xl p-1 text-stone-400 hover:bg-paper-soft"><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {contacts.length === 0 ? (
                <p className="py-6 text-center text-xs text-stone-400">No saved contacts yet.</p>
              ) : (
                contacts.map((c) => (
                  <button
                    key={c.contactUserId}
                    onClick={async () => {
                      setContactOpen(false);
                      await sendMessage({
                        kind: 'contact',
                        text: `Contact: ${c.user?.name}`,
                        contactCard: {
                          userId: c.user?._id,
                          name: c.user?.name,
                          username: c.user?.username,
                          phone: c.user?.phone,
                          avatarColor: c.user?.avatarColor,
                        },
                      });
                      onSent?.();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-paper-soft dark:hover:bg-paper-darkSoft"
                  >
                    <div>
                      <div className="font-semibold">{c.user?.name}</div>
                      <div className="font-mono text-[10px] text-stone-500">@{c.user?.username}</div>
                    </div>
                    <span className="font-semibold text-brand-600 dark:text-brand-400">Share</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
