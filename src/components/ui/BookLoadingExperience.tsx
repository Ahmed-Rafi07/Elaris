// ==============================================================================
// ELARIS — OBSIDIAN JOURNAL BOOK-OPENING INITIAL LOADING EXPERIENCE
// ==============================================================================
// Displays ONCE per full application load / browser refresh while auth session
// restores and essential workspace data hydrates. Never replays on internal
// route navigation.
// ==============================================================================

import React, { useEffect, useState } from 'react';
import { ElarisMark } from './ElarisLogo';

export interface BookLoadingExperienceProps {
  isReady: boolean;
  onComplete: () => void;
  statusMessage?: string;
}

type BookPhase = 'loading' | 'opening' | 'entering';

export const BookLoadingExperience: React.FC<BookLoadingExperienceProps> = ({
  isReady,
  onComplete,
  statusMessage = 'Preparing your workspace...',
}) => {
  const [phase, setPhase] = useState<BookPhase>('loading');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  // Subscribe to reduced-motion preference changes cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);

    setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Choreograph opening -> camera entry -> seamless dashboard reveal once ready
  useEffect(() => {
    if (!isReady) {
      setPhase('loading');
      return;
    }

    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(() => {
        onComplete();
      }, 180);
      return () => window.clearTimeout(quickTimer);
    }

    let rafId1 = 0;
    let rafId2 = 0;
    let enterTimer = 0;
    let completeTimer = 0;

    // Wait two frames so the initial closed-book geometry is painted before 3D CSS transition begins
    rafId1 = window.requestAnimationFrame(() => {
      rafId2 = window.requestAnimationFrame(() => {
        setPhase('opening');

        enterTimer = window.setTimeout(() => {
          setPhase('entering');
        }, 1020);

        completeTimer = window.setTimeout(() => {
          onComplete();
        }, 1720);
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId1);
      window.cancelAnimationFrame(rafId2);
      window.clearTimeout(enterTimer);
      window.clearTimeout(completeTimer);
    };
  }, [isReady, prefersReducedMotion, onComplete]);

  const isOpen = phase === 'opening' || phase === 'entering';
  const isEntering = phase === 'entering';

  return (
    <div
      data-testid="elaris-book-loader"
      data-phase={phase}
      role="status"
      aria-live="polite"
      aria-label="Loading ELARIS"
      className="fixed inset-0 z-[100] bg-[#050505] flex flex-col items-center justify-center overflow-hidden select-none transition-opacity duration-700 ease-out"
      style={{
        opacity: isEntering ? 0 : 1,
        pointerEvents: isEntering ? 'none' : 'auto',
      }}
    >
      {/* Subtle Ambient Warm Obsidian Glow */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full pointer-events-none transition-all duration-1000"
        style={{
          background:
            'radial-gradient(circle, rgba(232, 207, 165, 0.08) 0%, rgba(201, 130, 96, 0.03) 45%, transparent 72%)',
          transform: isOpen
            ? 'translate(-50%, -50%) scale(1.25)'
            : 'translate(-50%, -50%) scale(0.95)',
        }}
      />

      {/* 3D Camera & Perspective Stage */}
      <div className="elaris-book-perspective relative z-10 flex flex-col items-center justify-center">
        <div
          data-phase={phase}
          className="elaris-book-camera relative w-[200px] h-[274px] sm:w-[250px] sm:h-[340px]"
        >
          {/* Ground Shadow */}
          <div
            aria-hidden="true"
            className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[115%] h-10 rounded-full blur-2xl transition-opacity duration-700"
            style={{
              background: 'rgba(0, 0, 0, 0.92)',
              opacity: isEntering ? 0 : 0.9,
            }}
          />

          {/* 1. Back Obsidian Hardcover & Right Page Block */}
          <div
            className="absolute inset-0 rounded-r-xl rounded-l-sm border shadow-[0_28px_70px_-14px_rgba(0,0,0,0.95)]"
            style={{
              background: 'linear-gradient(155deg, #131210 0%, #090908 65%, #050505 100%)',
              borderColor: 'rgba(232, 207, 165, 0.22)',
              transform: 'translateZ(-10px)',
            }}
          >
            {/* Copper Spine Binding Strip */}
            <div
              className="absolute left-0 top-0 bottom-0 w-4 sm:w-5 rounded-l-sm border-r"
              style={{
                background: 'linear-gradient(90deg, #070706 0%, #1B1714 60%, #0C0B0A 100%)',
                borderColor: 'rgba(201, 130, 96, 0.25)',
              }}
            >
              {/* Raised Spine Ribs */}
              <div className="h-full flex flex-col justify-between py-6 px-0.5">
                {[0, 1, 2, 3].map((rib) => (
                  <div
                    key={rib}
                    className="h-[2px] w-full rounded-full"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(232, 207, 165, 0.45) 50%, transparent 100%)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Stationary Right-Side Inner Page Spread */}
            <div
              className="absolute top-2 bottom-2 right-2 left-4 sm:left-5 rounded-r-lg overflow-hidden border-r"
              style={{
                background: 'linear-gradient(90deg, #161411 0%, #1E1B16 14%, #24201A 92%, #191612 100%)',
                borderColor: 'rgba(232, 207, 165, 0.22)',
              }}
            >
              {/* Subtle Spine Gutter Shadow */}
              <div
                className="absolute left-0 top-0 bottom-0 w-8 pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, rgba(0,0,0,0.65) 0%, transparent 100%)',
                }}
              />

              {/* Refined Journal Page Rule Lines & Header */}
              <div className="relative h-full p-5 sm:p-6 flex flex-col justify-between opacity-75">
                <div className="flex items-center justify-between border-b border-[#E8CFA5]/15 pb-2">
                  <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.22em] text-[#E8CFA5]/70">
                    Daily Ledger
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DFA45D]/60" />
                </div>

                <div className="space-y-3 my-auto">
                  {[0, 1, 2, 3, 4, 5].map((line) => (
                    <div
                      key={line}
                      className="h-[1px] w-full"
                      style={{
                        background:
                          line === 0
                            ? 'rgba(232, 207, 165, 0.25)'
                            : 'rgba(245, 242, 237, 0.08)',
                        width: line === 5 ? '65%' : '100%',
                      }}
                    />
                  ))}
                </div>

                <div className="text-[8px] font-mono tracking-widest text-[#A89F91]/60 uppercase text-right">
                  Make today count.
                </div>
              </div>
            </div>
          </div>

          {/* 2. Warm Emergent Spine Light (Blooms as book opens) */}
          <div
            aria-hidden="true"
            className="elaris-book-light absolute top-3 bottom-3 left-3 right-3 rounded-lg pointer-events-none"
            style={{
              transform: isOpen ? 'translateZ(6px) scale(1.06)' : 'translateZ(-2px) scale(0.55)',
              opacity: isOpen ? 1 : 0,
              background:
                'radial-gradient(ellipse at 18% 50%, rgba(232, 207, 165, 0.45) 0%, rgba(223, 164, 93, 0.2) 38%, rgba(201, 130, 96, 0.06) 62%, transparent 82%)',
              filter: 'blur(12px)',
            }}
          />

          {/* 3. Realistic Turning Pages (Staggered 3D Leaves) */}
          <div
            aria-hidden="true"
            className="elaris-book-leaf elaris-book-leaf-3 absolute top-2 bottom-2 right-2 left-4 sm:left-5 rounded-r-lg border"
            style={{
              background: 'linear-gradient(90deg, #1B1814 0%, #27221B 85%, #1D1A15 100%)',
              borderColor: 'rgba(232, 207, 165, 0.14)',
              transform: isOpen ? 'translateZ(2px) rotateY(-136deg)' : 'translateZ(1px) rotateY(0deg)',
            }}
          />
          <div
            aria-hidden="true"
            className="elaris-book-leaf elaris-book-leaf-2 absolute top-2 bottom-2 right-2 left-4 sm:left-5 rounded-r-lg border"
            style={{
              background: 'linear-gradient(90deg, #1D1A16 0%, #2B251E 85%, #201C16 100%)',
              borderColor: 'rgba(232, 207, 165, 0.16)',
              transform: isOpen ? 'translateZ(3px) rotateY(-148deg)' : 'translateZ(2px) rotateY(0deg)',
            }}
          />
          <div
            aria-hidden="true"
            className="elaris-book-leaf elaris-book-leaf-1 absolute top-2 bottom-2 right-2 left-4 sm:left-5 rounded-r-lg border"
            style={{
              background: 'linear-gradient(90deg, #201C17 0%, #2E2820 85%, #221E18 100%)',
              borderColor: 'rgba(232, 207, 165, 0.2)',
              transform: isOpen ? 'translateZ(4px) rotateY(-157deg)' : 'translateZ(3px) rotateY(0deg)',
            }}
          />

          {/* 4. Obsidian & Champagne Front Cover (Pivots Open Along Left Spine) */}
          <div
            className="elaris-book-pivot absolute inset-0"
            style={{
              transform: isOpen ? 'translateZ(6px) rotateY(-164deg)' : 'translateZ(6px) rotateY(0deg)',
            }}
          >
            {/* Outer Front Cover Face */}
            <div
              className="elaris-book-cover-front absolute inset-0 rounded-r-xl rounded-l-sm border flex flex-col items-center justify-between p-5 sm:p-7 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
              style={{
                background: 'linear-gradient(145deg, #141311 0%, #0B0B0A 55%, #070706 100%)',
                borderColor: 'rgba(232, 207, 165, 0.3)',
              }}
            >
              {/* Left Cover Hinge Crease */}
              <div
                aria-hidden="true"
                className="absolute left-3 sm:left-4 top-0 bottom-0 w-[1px]"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(201, 130, 96, 0.35) 20%, rgba(232, 207, 165, 0.35) 80%, transparent 100%)',
                }}
              />

              {/* Debossed Double Filigree Border */}
              <div
                aria-hidden="true"
                className="absolute inset-3 sm:inset-4 left-5 sm:left-6 rounded-r-lg border pointer-events-none"
                style={{ borderColor: 'rgba(232, 207, 165, 0.16)' }}
              />

              {/* Subtle Champagne Corner Accents */}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="absolute top-3 right-3 w-3.5 h-3.5 text-[#E8CFA5]/45"
                fill="none"
              >
                <path d="M4 2H20V18" stroke="currentColor" strokeWidth="1.2" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="absolute bottom-3 right-3 w-3.5 h-3.5 text-[#C98260]/45"
                fill="none"
              >
                <path d="M4 22H20V6" stroke="currentColor" strokeWidth="1.2" />
              </svg>

              {/* Top Foil Edition Label */}
              <div className="relative z-10 w-full pl-2 flex items-center justify-center">
                <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.28em] text-[#C98260]/80">
                  Vol. I · Daily OS
                </span>
              </div>

              {/* Center Debossed ELARIS Emblem */}
              <div className="relative z-10 pl-2 flex flex-col items-center gap-3">
                <div
                  className="p-2.5 sm:p-3 rounded-xl border shadow-inner"
                  style={{
                    background: 'rgba(232, 207, 165, 0.04)',
                    borderColor: 'rgba(232, 207, 165, 0.28)',
                  }}
                >
                  <ElarisMark size={28} />
                </div>

                <div className="text-center space-y-1">
                  <div className="text-base sm:text-lg font-display font-bold tracking-[0.26em] text-[#F5F2ED]">
                    ELARIS
                  </div>
                  <div
                    className="mx-auto h-[1px] w-12"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, #E8CFA5 50%, transparent 100%)',
                    }}
                  />
                </div>
              </div>

              {/* Bottom Tagline Foil Stamp */}
              <div className="relative z-10 pl-2 text-center">
                <span className="text-[9px] sm:text-[10px] font-mono tracking-[0.14em] text-[#E8CFA5]/75">
                  Make today count.
                </span>
              </div>
            </div>

            {/* Inner Front Endpaper (Visible once cover swings open) */}
            <div
              className="elaris-book-cover-inside absolute inset-0 rounded-l-xl rounded-r-sm border p-5 flex flex-col justify-between"
              style={{
                background: 'linear-gradient(215deg, #171411 0%, #100E0C 70%, #090807 100%)',
                borderColor: 'rgba(232, 207, 165, 0.2)',
              }}
            >
              <div className="border border-[#E8CFA5]/10 rounded-l-lg h-full p-4 flex flex-col justify-between">
                <span className="text-[8px] font-mono uppercase tracking-[0.22em] text-[#E8CFA5]/45">
                  Ex Libris
                </span>
                <div className="border-t border-[#E8CFA5]/15 pt-2">
                  <span className="text-[9px] font-mono text-[#A89F91]/60 tracking-wider">
                    ELARIS · Focus &amp; Mastery
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Typography & Status Caption Beneath Book */}
        <div
          className="mt-8 sm:mt-10 flex flex-col items-center text-center transition-all duration-500"
          style={{
            opacity: isOpen ? 0 : 1,
            transform: isOpen ? 'translateY(8px)' : 'translateY(0)',
          }}
        >
          <h1 className="text-lg sm:text-xl font-display font-bold tracking-[0.28em] text-[#F5F2ED] pl-[0.28em]">
            ELARIS
          </h1>
          <p className="text-xs font-mono tracking-[0.16em] text-[#E8CFA5]/80 mt-1.5">
            Make today count.
          </p>

          {/* Subtle Warm Champagne Progress Hairline (No Spinning Loader) */}
          <div className="w-36 h-[1px] bg-[#1F1C18] rounded-full overflow-hidden mt-5 relative">
            <div
              className="absolute inset-y-0 w-16 animate-shimmer rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #E8CFA5 50%, #C98260 75%, transparent 100%)',
              }}
            />
          </div>

          <p className="text-[11px] font-mono text-[#8A8278] mt-3">
            {statusMessage}
          </p>
        </div>
      </div>
    </div>
  );
};
