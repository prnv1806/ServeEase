import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './ui/Button.jsx';

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="glass-card rounded-2xl p-10 text-center flex flex-col items-center">
      <div className="relative w-[120px] h-[120px] flex items-center justify-center mb-4">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full text-[#FEF3C7] dark:text-[#3F3A36]"
          aria-hidden="true"
        >
          <circle cx="60" cy="60" r="52" fill="currentColor" fillOpacity="0.8" />
          <circle
            cx="60"
            cy="60"
            r="38"
            fill="none"
            stroke="#E7E5E4"
            className="dark:stroke-[#44403C]"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
        </svg>
        <Icon
          className="w-12 h-12 text-[#C2410C] dark:text-[#FB923C] absolute"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </div>

      <h3 className="text-base font-semibold text-[#292524] dark:text-[#FAFAF9]">{title}</h3>
      {description && (
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
