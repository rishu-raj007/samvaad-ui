import React from 'react';
import { getInitials } from '../../utils/format.js';

export function Avatar({ name = '?', color = '#C2410C', url = null, size = 40, online = false, ring = null, icon = null }) {
  // Architectural rounded squircle geometry (distinct from classic round bubbles on WhatsApp/Telegram)
  const radius = Math.max(10, Math.round(size * 0.30));
  const style = {
    width: size,
    height: size,
    backgroundColor: color,
    borderRadius: radius,
    fontSize: Math.max(11, Math.round(size * 0.34)),
  };

  return (
    <div className="relative inline-flex shrink-0 select-none" style={{ width: size, height: size }}>
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden font-semibold tracking-wide text-white shadow-sm ${
          ring === 'unread'
            ? 'ring-2 ring-brand-600 ring-offset-2 ring-offset-[#FCF9F4] dark:ring-brand-400 dark:ring-offset-[#181614]'
            : ring === 'muted'
              ? 'ring-2 ring-stone-300 ring-offset-2 ring-offset-[#FCF9F4] dark:ring-stone-700 dark:ring-offset-[#181614]'
              : ''
        }`}
        style={style}
      >
        {url ? (
          <img src={url} alt={name} className="h-full w-full object-cover" />
        ) : icon ? (
          icon
        ) : (
          <span className="font-display">{getInitials(name)}</span>
        )}
      </div>
      {online && (
        <span
          className="absolute -bottom-0.5 -right-0.5 rounded-[5px] bg-emerald-500 ring-2 ring-[#FCF9F4] dark:ring-[#181614]"
          style={{ width: Math.max(9, Math.round(size * 0.22)), height: Math.max(9, Math.round(size * 0.22)) }}
        />
      )}
    </div>
  );
}
