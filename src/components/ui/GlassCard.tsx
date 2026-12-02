import React from 'react';
import { cn } from '@/lib/utils';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
  bordered?: boolean;
  gradientBorder?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  elevated = false,
  interactive = false,
  bordered = true,
  gradientBorder = false,
  ...props
}) => {
  return (
    <div
      className={cn(
        'rounded-2xl transition-all duration-200 relative',
        elevated
          ? 'bg-[#181818] shadow-[0_8px_30px_rgba(0,0,0,0.6)]'
          : 'bg-[#101010] shadow-[0_4px_20px_rgba(0,0,0,0.4)]',
        bordered && (
          gradientBorder
            ? 'border border-[#3A3A3A] shadow-[0_0_20px_-6px_rgba(255,255,255,0.04)]'
            : 'border border-[#292929]'
        ),
        interactive &&
          'hover:bg-[#141414] hover:border-[#3A3A3A] hover:shadow-[0_12px_36px_rgba(0,0,0,0.7)] cursor-pointer hover:-translate-y-0.5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
