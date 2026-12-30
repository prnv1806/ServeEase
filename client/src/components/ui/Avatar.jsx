import React from 'react';
import { cn } from '../../lib/utils.js';

const PALETTE = [
  'bg-[#C2410C] text-white',
  'bg-[#9A3412] text-white',
  'bg-[#D97706] text-white',
  'bg-[#B45309] text-white',
  'bg-[#065F46] text-white',
  'bg-[#7C2D12] text-white',
  'bg-[#92400E] text-white',
  'bg-[#57534E] text-white',
  'bg-[#EA580C] text-white',
  'bg-[#292524] text-[#FAFAF9]',
];

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-[72px] h-[72px] text-xl',
};

const DOT_COLORS = {
  online: 'bg-[#065F46] dark:bg-[#6EE7B7]',
  offline: 'bg-[#57534E] dark:bg-[#A8A29E]',
  busy: 'bg-[#F59E0B] dark:bg-[#FBBF24]',
};

function hashName(name = '') {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTE[h % PALETTE.length];
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({ name, src, size = 'md', status, className }) {
  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name || 'User avatar'}
          loading="lazy"
          className={cn('rounded-full object-cover ring-2 ring-white dark:ring-[#292524]', SIZES[size])}
        />
      ) : (
        <div
          aria-label={name || 'User avatar'}
          className={cn(
            'rounded-full font-semibold flex items-center justify-center select-none ring-2 ring-white dark:ring-[#292524]',
            SIZES[size],
            hashName(name)
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {status && (
        <span
          title={status}
          className={cn(
            'absolute bottom-0 right-0 block rounded-full ring-2 ring-white dark:ring-[#292524]',
            size === 'xs' || size === 'sm' ? 'w-2 h-2' : 'w-3 h-3',
            DOT_COLORS[status] || DOT_COLORS.online
          )}
        />
      )}
    </div>
  );
}
