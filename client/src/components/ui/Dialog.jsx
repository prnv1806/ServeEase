import React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const SIZE_CLASSES = {
  sm: 'max-w-[380px]',
  md: 'max-w-[520px]',
  lg: 'max-w-[720px]',
  xl: 'max-w-[960px]',
  full: 'max-w-full sm:max-w-[520px]',
};

export function Dialog({ open, onOpenChange, children }) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </RadixDialog.Root>
  );
}

export function DialogContent({
  title,
  description,
  size = 'md',
  className,
  children,
}) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out" />
      <RadixDialog.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C] shadow-xl p-6 max-h-[90vh] overflow-y-auto focus:outline-none',
          SIZE_CLASSES[size],
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            {title && (
              <RadixDialog.Title className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9] leading-tight">
                {title}
              </RadixDialog.Title>
            )}
            {description && (
              <RadixDialog.Description className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                {description}
              </RadixDialog.Description>
            )}
          </div>
          <RadixDialog.Close
            className="rounded-lg p-1.5 text-[#57534E] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-[#FAFAF9] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </RadixDialog.Close>
        </div>
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function SheetContent({ side = 'right', title, description, children, className }) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
      <RadixDialog.Content
        className={cn(
          'fixed z-50 bg-white dark:bg-[#292524] border-[#E7E5E4] dark:border-[#44403C] shadow-xl p-5 overflow-y-auto focus:outline-none',
          side === 'left' && 'inset-y-0 left-0 w-72 border-r',
          side === 'right' && 'inset-y-0 right-0 w-full max-w-sm border-l',
          side === 'bottom' && 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl border-t pb-safe',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {title && (
              <RadixDialog.Title className="text-base font-bold text-[#292524] dark:text-[#FAFAF9]">
                {title}
              </RadixDialog.Title>
            )}
            {description && (
              <RadixDialog.Description className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                {description}
              </RadixDialog.Description>
            )}
          </div>
          <RadixDialog.Close
            className="rounded-lg p-1.5 text-[#57534E] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-[#FAFAF9] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </RadixDialog.Close>
        </div>
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
