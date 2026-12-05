import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'outline' | 'cyber';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
        variant === 'default' && 'border-transparent bg-primary/15 text-primary',
        variant === 'cyber' && 'border-indigo-500/35 bg-indigo-500/15 text-indigo-300',
        variant === 'outline' && 'border-border text-muted-foreground',
        className
      )}
      {...props}
    />
  );
}
