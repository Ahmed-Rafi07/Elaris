import React from 'react';
import { cn } from '@/lib/utils';
import { Priority } from '@/types';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'secondary' | 'outline' | 'success' | 'warning' | 'danger' | 'amber' | 'rose';
  priority?: Priority;
  color?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = 'default',
  priority,
  color,
  style,
  ...props
}) => {
  // If priority is specified, format cleanly
  if (priority) {
    const priorityClasses = {
      low: 'bg-white/[0.04] text-[#A6A19B] border border-white/[0.08]',
      medium: 'bg-[#E4B46F]/10 text-[#E4B46F] border border-[#E4B46F]/25',
      high: 'bg-[#D98282]/12 text-[#D98282] border border-[#D98282]/30 font-medium',
    };
    return (
      <span
        className={cn(
          'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono capitalize tracking-wide select-none',
          priorityClasses[priority],
          className
        )}
        {...props}
      >
        {priority}
      </span>
    );
  }

  // If a custom color is specified (e.g. from category)
  if (color) {
    return (
      <span
        className={cn(
          'inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border select-none',
          className
        )}
        style={{
          backgroundColor: `${color}18`,
          borderColor: `${color}40`,
          color: color,
          ...style,
        }}
        {...props}
      >
        <span
          className="w-1.5 h-1.5 rounded-full mr-1.5 flex-shrink-0"
          style={{ backgroundColor: color }}
        />
        {children}
      </span>
    );
  }

  const variants = {
    default: 'bg-white/[0.045] text-[#A6A19B] border border-white/[0.08]',
    accent: 'bg-[#E8CFA5]/12 text-[#E8CFA5] border border-[#E8CFA5]/30',
    amber: 'bg-[#DFA45D]/12 text-[#DFA45D] border border-[#DFA45D]/30',
    rose: 'bg-[#CE918B]/12 text-[#CE918B] border border-[#CE918B]/30',
    secondary: 'bg-white/[0.03] text-[#77716A] border border-white/[0.06]',
    outline: 'bg-transparent text-[#A6A19B] border border-white/20',
    success: 'bg-[#79B99A]/15 text-[#79B99A] border border-[#79B99A]/30',
    warning: 'bg-[#E4B46F]/15 text-[#E4B46F] border border-[#E4B46F]/30',
    danger: 'bg-[#D98282]/15 text-[#D98282] border border-[#D98282]/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border select-none',
        variants[variant],
        className
      )}
      style={style}
      {...props}
    >
      {children}
    </span>
  );
};
