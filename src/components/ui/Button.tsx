import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'gradient';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      leftIcon,
      rightIcon,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-200 select-none disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-[#3A3A3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]';

    const variants = {
      primary:
        'bg-[#F5F5F5] text-[#050505] font-semibold hover:bg-[#E5E5E5] shadow-[0_2px_10px_rgba(255,255,255,0.08)] border border-white/20',
      gradient:
        'bg-[#F5F5F5] text-[#050505] font-semibold hover:bg-[#E5E5E5] shadow-[0_2px_10px_rgba(255,255,255,0.08)] border border-white/20',
      secondary:
        'bg-[#101010] hover:bg-[#181818] text-[#F5F5F5] border border-[#292929] hover:border-[#3A3A3A] shadow-sm',
      ghost:
        'text-[#A1A1A1] hover:text-[#F5F5F5] hover:bg-[#141414] border border-transparent',
      danger:
        'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20',
      outline:
        'border border-[#292929] text-[#F5F5F5] hover:bg-[#141414] hover:border-[#3A3A3A]',
    };

    const sizes = {
      sm: 'text-xs px-2.5 py-1.5 rounded-lg gap-1.5',
      md: 'text-sm px-3.5 py-2 rounded-xl gap-2',
      lg: 'text-base px-5 py-2.5 rounded-xl gap-2.5',
      icon: 'p-2 rounded-xl aspect-square',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
