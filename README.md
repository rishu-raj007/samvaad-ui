# Aaj-Kal — Instant Messaging, Communities & Broadcast Channels

A full-stack, privacy-first instant messaging platform built with **React (Vite + Tailwind CSS)**, **Express**, **Socket.IO**, **WebRTC**, **MongoDB (Mongoose)**, and **Redis**.

> Formal specification: see [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Key Highlights
- **Direct Discovery & Messaging (Zero Friend Requests):** Exact-match rate-limited lookup by mobile number or `@username`, profile QR codes, direct invite links, optional permission-gated contact sync with unregistered invite flow, username-only mode (hide mobile number), and auto-creation of 1:1 conversations on the first message.
- **Rich Messaging:** Private 1:1, group chats, self-messaging ("Message Yourself"), attachments (image/video/document), voice notes with waveform playback, contact cards, static & live location sharing, offline SVG stickers/GIFs/emojis, reactions, reply/forward/edit/delete, delivery/read receipts, typing & recording indicators, disappearing messages, pinned & starred messages, archived & PIN-locked chats, search, drafts, broadcast lists, polls, and view-once media.
- **Updates (Status + Broadcast Channels):** 24-hour expiring text/photo/video statuses with view lists, reactions, private replies, custom visibility, and mute/unmute; independent **Broadcast Channels** (kept separate from personal profiles) with discovery, subscriptions, reactions, polls, admin/mod permissions, and QR invites.
- **Communities:** Public & private communities with announcement groups, multiple linked sub-groups, admin/moderator roles, and QR invites.
- **Audio & Video Calls:** WebRTC 1:1 audio/video calling with Socket.IO signaling, ringtone chime, incoming/missed call notifications, call history, mute/camera controls, screen sharing, and self-hosted LiveKit SFU configuration for scalable group rooms.
- **Privacy & Spam Protection:** Unknown-sender inbox, block/report, messaging & lookup rate limits, silence unknown callers, group-add restrictions, granular visibility matrix, anti-enumeration lookup guards, and multi-device JWT session management.
- **Excluded Social Features:** No friend requests, personal followers/following, mutual friends, public profile timelines, social media feeds, public profile posts, or matchmaking.

## Quick Start

```bash
# 1. Install dependencies (root, server, client)
npm run install:all

# 2. Optional: start MongoDB + Redis (+ LiveKit SFU with --profile sfu)
docker compose up -d
# Or with SFU:
# docker compose --profile sfu up -d

# 3. Copy environment template (optional)
cp .env.example .env

# 4. Run server (:5000) and client (:5173) together
npm run dev
```

> **Zero-config local dev:** If MongoDB or Redis are not running locally, the server automatically falls back to a persistent JSON store (`server/data/dev-store.json`) and in-memory rate limiter/presence so you can run and test every feature immediately.

## Demo Accounts
Sign in with one click on the login screen or use password `aajkal123`:
- **Aarav Mehta** — `@aarav` (`+919820100001`) · Locked Chats demo PIN: `1234`
- **Priya Nair** — `@priya` (mobile number hidden)
- **Kabir Rao** — `@kabir` (`+919820100003`)
- **Meera Sen** — `@meera` (`+919820100004`)
- **Rohan Verma** — `@rohan_v` (unknown sender demo)

Open two browser tabs signed in as two different demo users (e.g., `@aarav` and `@priya`) to experience real-time Socket.IO messaging, typing/recording indicators, live polls, status updates, and WebRTC calls!
