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
  const [pickerTab, setPickerTab] = useState(null); // null | 'emoji' | 'sticker' | 'gif'
  const [attachOpen, setAttachOpen] = useState(false);
  const [viewOnce, setViewOnce] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const draftTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Poll modal fields
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollMulti, setPollMulti] = useState(false);

  // Location fields
  const [locLabel, setLocLabel] = useState('Mumbai, Maharashtra');
  const [locIsLive, setLocIsLive] = useState(false);

  // Load saved draft or edit text
  useEffect(() => {
    if (editingMsg) {
      setText(editingMsg.text || '');
    } else {
      setText(conversation?.prefs?.draft || '');
    }
  }, [conversation?._id, editingMsg?._id]);

  // Persist draft debounced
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
      await sendMessage({
        kind: 'text',
        text: trimmed,
        replyToId: replyTo?._id || null,
      });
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
      recorderRef.current = null; // Fallback simulated voice note if mic unavailable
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
        toast('Sent voice note (mic unavailable, simulated waveform)', 'info');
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
      <div className="border-t border-slate-200/80 bg-white/90 px-4 py-3 text-center text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-[#131A22] dark:text-slate-400">
        {disabledReason}
      </div>
    );
  }

  return (
    <div className="relative border-t border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-[#131A22]/95 md:px-5">
      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />

      {/* Reply / Edit Banner */}
      {(replyTo || editingMsg) && (
        <div className="mb-2 flex items-center justify-between rounded-xl border-l-4 border-brand-600 bg-brand-50/70 px-3 py-1.5 text-xs dark:bg-teal-950/40">
          <div className="min-w-0">
            <div className="font-semibold text-brand-700 dark:text-teal-300">
              {editingMsg ? 'Editing message' : 'Replying to message'}
            </div>
            <div className="truncate text-slate-600 dark:text-slate-300">
              {(editingMsg || replyTo)?.text || (editingMsg || replyTo)?.kind}
            </div>
          </div>
          <button
            onClick={() => (editingMsg ? onCancelEdit() : onCancelReply())}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-200/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Emoji / Sticker / GIF Picker Drawer */}
      {pickerTab && (
        <div className="mb-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-elevated dark:border-slate-700 dark:bg-[#1A232E]">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex gap-1">
              {['emoji', 'sticker', 'gif'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setPickerTab(tab)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                    pickerTab === tab ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab}s
                </button>
              ))}
            </div>
            <button onClick={() => setPickerTab(null)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-4 w-4" />
            </button>
          </div>

          {pickerTab === 'emoji' && (
            <div className="space-y-2.5">
              {EMOJI_GROUPS.map((g) => (
                <div key={g.label}>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g.label}</div>
                  <div className="grid grid-cols-9 gap-1">
                    {g.emojis.map((em) => (
                      <button
                        key={em}
                        onClick={() => updateDraft(text + em)}
                        className="rounded-lg p-1 text-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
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
                <button
                  key={stk.id}
                  onClick={() => sendSticker(stk)}
                  className="rounded-xl p-1.5 transition hover:scale-105 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={stk.label}
                >
                  <img src={stk.url} alt={stk.label} className="mx-auto h-16 w-16" />
                </button>
              ))}
            </div>
          )}

          {pickerTab === 'gif' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {GIF_LIBRARY.map((gif) => (
                <button
                  key={gif.id}
                  onClick={() => sendGif(gif)}
                  className={`flex h-20 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${gif.bg} text-white transition hover:scale-[1.02]`}
                >
                  <span className="text-2xl">{gif.emoji}</span>
                  <span className="text-[10px] font-bold tracking-wider">{gif.caption}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Attach Menu */}
      {attachOpen && (
        <div className="absolute bottom-[70px] left-4 z-30 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated dark:border-slate-700 dark:bg-[#1A232E]">
          <button
            onClick={() => { fileInputRef.current.accept = 'image/*,video/*'; fileInputRef.current.click(); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Image className="h-4 w-4 text-emerald-600" /> Photo or Video
          </button>
          <button
            onClick={() => { fileInputRef.current.accept = '.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.json,.zip'; fileInputRef.current.click(); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileText className="h-4 w-4 text-blue-600" /> Document
          </button>
          <button
            onClick={() => { setAttachOpen(false); setLocationOpen(true); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4 text-rose-600" /> Static / Live Location
          </button>
          <button
            onClick={() => { setAttachOpen(false); setContactOpen(true); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Contact className="h-4 w-4 text-violet-600" /> Share Contact
          </button>
          <button
            onClick={() => { setAttachOpen(false); setPollOpen(true); }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="h-4 w-4 text-amber-600" /> Create Poll
          </button>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
          <label className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
            <span className="flex items-center gap-2"><EyeOff className="h-4 w-4 text-brand-600" /> View-once media</span>
            <input type="checkbox" checked={viewOnce} onChange={(e) => setViewOnce(e.target.checked)} className="accent-[#0D6E6E]" />
          </label>
        </div>
      )}

      {/* Main Composer Row */}
      {recording ? (
        <div className="flex items-center justify-between rounded-2xl bg-rose-50 px-4 py-2.5 dark:bg-rose-950/40">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
            <span>Recording voice note… {formatDuration(recordSec)}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                clearInterval(recordTimerRef.current);
                recorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
                setRecording(false);
                socket?.emit('typing:stop', { conversationId: conversation?._id });
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-white dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              onClick={stopAndSendRecording}
              className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Square className="h-3 w-3 fill-white" /> Send
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSend} className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => { setPickerTab((p) => (p ? null : 'emoji')); setAttachOpen(false); }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
            title="Emoji, Stickers & GIFs"
          >
            <Smile className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => { setAttachOpen((v) => !v); setPickerTab(null); }}
            className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
              viewOnce ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
            title="Attachments, Polls, Location & Contacts"
          >
            <Paperclip className="h-5 w-5" />
            {viewOnce && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-500" />}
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
            placeholder={viewOnce ? 'View-once enabled — attach media or type…' : 'Write a message…'}
            className="max-h-32 flex-1 resize-none rounded-2xl border border-slate-200/80 bg-[#F5F4EF] px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#1A232E] dark:focus:border-teal-400"
          />

          {text.trim() ? (
            <button
              type="submit"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white shadow-soft transition hover:bg-brand-700"
              title={editingMsg ? 'Save edit' : 'Send message'}
            >
              <Send className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white shadow-soft transition hover:bg-brand-700"
              title="Record voice note"
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </form>
      )}

      {/* Poll Modal */}
      {pollOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setPollOpen(false)}>
          <form onSubmit={createPoll} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#141B23]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Create Poll</h3>
              <button type="button" onClick={() => setPollOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <input
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Ask a question..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
              required
            />
            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <input
                  key={idx}
                  value={opt}
                  onChange={(e) => setPollOptions((arr) => arr.map((v, i) => (i === idx ? e.target.value : v)))}
                  placeholder={`Option ${idx + 1}`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
                />
              ))}
              {pollOptions.length < 6 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((arr) => [...arr, ''])}
                  className="text-xs font-semibold text-brand-600 hover:underline dark:text-teal-300"
                >
                  + Add option
                </button>
              )}
            </div>
            <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Allow multiple answers</span>
              <input type="checkbox" checked={pollMulti} onChange={(e) => setPollMulti(e.target.checked)} className="accent-[#0D6E6E]" />
            </label>
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              Send Poll
            </button>
          </form>
        </div>
      )}

      {/* Location Modal */}
      {locationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setLocationOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#141B23]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Share Location</h3>
              <button onClick={() => setLocationOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <input
              value={locLabel}
              onChange={(e) => setLocLabel(e.target.value)}
              placeholder="Location label"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div>
                <div className="text-xs font-semibold">Share live location (1h)</div>
                <div className="text-[11px] text-slate-500">Updates in real time & can be stopped anytime</div>
              </div>
              <input type="checkbox" checked={locIsLive} onChange={(e) => setLocIsLive(e.target.checked)} className="accent-[#0D6E6E]" />
            </label>
            <button onClick={shareLocation} className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              {locIsLive ? 'Share Live Location' : 'Share Current Pin'}
            </button>
          </div>
        </div>
      )}

      {/* Share Contact Modal */}
      {contactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setContactOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-elevated dark:bg-[#141B23]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Share Contact Card</h3>
              <button onClick={() => setContactOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {contacts.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No saved contacts yet.</p>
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
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div>
                      <div className="font-semibold">{c.user?.name}</div>
                      <div className="text-[11px] text-slate-500">@{c.user?.username}</div>
                    </div>
                    <span className="font-semibold text-brand-600 dark:text-teal-300">Share</span>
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
