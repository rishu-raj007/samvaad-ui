export const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '🙏', '🔥'];

export const EMOJI_GROUPS = [
  { label: 'Frequent', emojis: ['😀', '😂', '🥹', '😍', '🤩', '😎', '🤔', '🙌', '👏', '🔥', '❤️', '✨', '🎉', '💯', '✅', '🙏', '🚀', '☕'] },
  { label: 'People', emojis: ['👋', '🤝', '✌️', '🫶', '💪', '👀', '🤷', '🫡', '🥳', '😴', '🤓', '😇', '🤗', '🤭', '😌', '🫠', '🙃', '😅'] },
  { label: 'Objects & Mood', emojis: ['📌', '📍', '🔒', '🛡️', '📢', '🎙️', '📷', '🎥', '📁', '⚡', '🌟', '🌙', '☀️', '🌈', '🎵', '🎯', '💡', '⏱️'] },
];

function svgDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Original vector sticker pack (works 100% offline with crisp rendering)
export const STICKER_PACK = [
  {
    id: 'stk_hi',
    label: 'Namaste / Hi',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#C2410C"/><circle cx="52" cy="60" r="14" fill="#2DD4BF" opacity="0.35"/><text x="90" y="96" text-anchor="middle" font-size="44" font-family="Arial,sans-serif">👋</text><text x="90" y="132" text-anchor="middle" font-size="22" font-weight="800" fill="#FFFFFF" font-family="system-ui,sans-serif">Hey there!</text></svg>`),
  },
  {
    id: 'stk_onmyway',
    label: 'On my way',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#1D4ED8"/><circle cx="136" cy="56" r="18" fill="#93C5FD" opacity="0.3"/><text x="90" y="96" text-anchor="middle" font-size="44">🚀</text><text x="90" y="132" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF" font-family="system-ui,sans-serif">On my way!</text></svg>`),
  },
  {
    id: 'stk_chai',
    label: 'Chai break',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#B45309"/><circle cx="56" cy="52" r="22" fill="#FDE68A" opacity="0.28"/><text x="90" y="96" text-anchor="middle" font-size="44">☕</text><text x="90" y="132" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF" font-family="system-ui,sans-serif">Chai time?</text></svg>`),
  },
  {
    id: 'stk_ship',
    label: 'Shipped',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#047857"/><circle cx="128" cy="120" r="26" fill="#6EE7B7" opacity="0.25"/><text x="90" y="96" text-anchor="middle" font-size="44">✅</text><text x="90" y="132" text-anchor="middle" font-size="21" font-weight="800" fill="#FFFFFF" font-family="system-ui,sans-serif">Shipped!</text></svg>`),
  },
  {
    id: 'stk_thanks',
    label: 'Thank you',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#7C3AED"/><circle cx="52" cy="124" r="20" fill="#DDD6FE" opacity="0.25"/><text x="90" y="96" text-anchor="middle" font-size="44">🙏</text><text x="90" y="132" text-anchor="middle" font-size="21" font-weight="800" fill="#FFFFFF" font-family="system-ui,sans-serif">Shukriya!</text></svg>`),
  },
  {
    id: 'stk_privacy',
    label: 'Private & Safe',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect x="14" y="24" width="152" height="132" rx="34" fill="#0F172A"/><circle cx="90" cy="78" r="32" fill="#2DD4BF" opacity="0.2"/><text x="90" y="94" text-anchor="middle" font-size="42">🛡️</text><text x="90" y="132" text-anchor="middle" font-size="18" font-weight="800" fill="#5EEAD4" font-family="system-ui,sans-serif">Stay Private</text></svg>`),
  },
];

// Curated animated SVG GIF-like loops (no broken external URLs or tracking!)
export const GIF_LIBRARY = [
  {
    id: 'gif_wave',
    title: 'Applause / Celebrate',
    tags: 'celebrate party yay congrats',
    bg: 'from-teal-600 via-emerald-500 to-cyan-500',
    emoji: '🎉',
    caption: 'BIG WIN!',
  },
  {
    id: 'gif_fire',
    title: 'That is Fire',
    tags: 'fire lit awesome cool',
    bg: 'from-orange-500 via-rose-500 to-amber-500',
    emoji: '🔥',
    caption: 'PURE FIRE',
  },
  {
    id: 'gif_loading',
    title: 'Thinking...',
    tags: 'thinking wait hmm loading',
    bg: 'from-indigo-600 via-blue-600 to-sky-500',
    emoji: '🤔',
    caption: 'ONE SEC...',
  },
  {
    id: 'gif_mindblown',
    title: 'Mind Blown',
    tags: 'wow omg mindblown shock',
    bg: 'from-violet-600 via-purple-600 to-fuchsia-500',
    emoji: '🤯',
    caption: 'WHOA!!',
  },
  {
    id: 'gif_thumbs',
    title: 'Sounds Good',
    tags: 'ok yes agree thumbs up',
    bg: 'from-emerald-600 via-teal-600 to-green-500',
    emoji: '👍',
    caption: 'SOUNDS GOOD',
  },
  {
    id: 'gif_laugh',
    title: 'LOL',
    tags: 'lol haha funny laugh',
    bg: 'from-amber-500 via-yellow-500 to-orange-500',
    emoji: '😂',
    caption: 'HA HA HA',
  },
];
