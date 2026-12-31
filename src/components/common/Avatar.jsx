import React from 'react';
import { getInitials } from '../../utils/format.js';

export function Avatar({ name = '?', color = '#0D6E6E', url = null, size = 40, online = false, ring = null, icon = null }) {
  const style = { width: size, height: size, backgroundColor: color, fontSize: Math.max(11, Math.round(size * 0.36)) };
  return (
    <div className="relative inline-flex shrink-0 select-none" style={{ width: size, height: size }}>
      <div
        className={`flex h-full w-full items-center justify-center rounded-full font-semibold text-white overflow-hidden ${
          ring === 'unread' ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-[#131A22]' :
          ring === 'muted' ? 'ring-2 ring-slate-300 dark:ring-slate-600 ring-offset-2 ring-offset-white dark:ring-offset-[#131A22]' : ''
        }`}
        style={style}
      >
        {url ? (
          <img src={url} alt={name} className="h-full w-full object-cover" />
        ) : icon ? (
          icon
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {online && (
        <span
          className="absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#131A22]"
          style={{ width: Math.max(9, Math.round(size * 0.24)), height: Math.max(9, Math.round(size * 0.24)) }}
        />
      )}
    </div>
  );
}
