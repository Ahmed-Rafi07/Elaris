import React from 'react';
import { cn } from '@/lib/utils';

export interface ElarisLogoProps {
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
  taglineClassName?: string;
}

/**
 * Geometric, architectural monogram for ELARIS based on the letter 'E'.
 * Features three precision horizontal bars anchored by a left vertical spine.
 */
export const ElarisMark: React.FC<{ size?: number; className?: string }> = ({
  size = 24,
  className,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-label="ELARIS logo"
    >
      <rect width="24" height="24" rx="5.5" fill="#101010" stroke="#292929" strokeWidth="1" />
      {/* Precision geometric E */}
      <path
        d="M6 5.5C5.44772 5.5 5 5.94772 5 6.5V17.5C5 18.0523 5.44772 18.5 6 18.5H17.5C18.0523 18.5 18.5 18.0523 18.5 17.5V16C18.5 15.4477 18.0523 15 17.5 15H8.5V13H14.5C15.0523 13 15.5 12.5523 15.5 12V10.5C15.5 9.94772 15.0523 9.5 14.5 9.5H8.5V7.5H17.5C18.0523 7.5 18.5 7.05228 18.5 6.5V5.5C18.5 4.94772 18.0523 4.5 17.5 4.5H6C5.44772 4.5 5 4.94772 5 5.5H6Z"
        fill="#F5F5F5"
      />
    </svg>
  );
};

export const ElarisLogo: React.FC<ElarisLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className,
  taglineClassName,
}) => {
  const sizeMap = {
    sm: { mark: 24, title: 'text-sm', tagline: 'text-[10px]' },
    md: { mark: 32, title: 'text-base', tagline: 'text-[11px]' },
    lg: { mark: 44, title: 'text-2xl', tagline: 'text-xs' },
    xl: { mark: 56, title: 'text-3xl', tagline: 'text-sm' },
  };

  const config =
    typeof size === 'number'
      ? {
          mark: size,
          title: size > 40 ? 'text-2xl' : size > 28 ? 'text-base' : 'text-sm',
          tagline: size > 40 ? 'text-xs' : 'text-[10px]',
        }
      : sizeMap[size] || sizeMap.md;

  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <ElarisMark size={config.mark} />

      {(showWordmark || showTagline) && (
        <div className="flex flex-col min-w-0 leading-tight">
          {showWordmark && (
            <span
              className={cn(
                'font-display font-bold tracking-tight text-[#F5F5F5]',
                config.title
              )}
            >
              ELARIS
            </span>
          )}
          {showTagline && (
            <span
              className={cn(
                'font-mono tracking-wider text-[#A1A1A1]',
                config.tagline,
                taglineClassName
              )}
            >
              Make today count.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
