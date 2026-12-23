import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1C1917] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#C2410C] text-white hover:bg-[#9A3412] hover:shadow-md hover:-translate-y-0.5',
        secondary:
          'bg-[#F59E0B] text-white hover:bg-[#D97706] hover:shadow-md hover:-translate-y-0.5',
        outline:
          'border border-[#E7E5E4] dark:border-[#44403C] bg-white dark:bg-[#292524] text-[#292524] dark:text-[#FAFAF9] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36]',
        ghost:
          'text-[#57534E] dark:text-[#A8A29E] hover:text-[#C2410C] dark:hover:text-[#FB923C] hover:bg-[#FEF3C7] dark:hover:bg-[#3F3A36]',
        danger:
          'bg-[#991B1B] text-white hover:bg-[#7F1D1D] hover:shadow-md hover:-translate-y-0.5',
        dangerOutline:
          'border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEE2E2]/40 dark:bg-[#450A0A]/40 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A]',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-md',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-6 text-sm rounded-xl',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size }), className);
    if (asChild) {
      return (
        <Slot ref={ref} className={classes} {...props}>
          {children}
        </Slot>
      );
    }
    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export default Button;
