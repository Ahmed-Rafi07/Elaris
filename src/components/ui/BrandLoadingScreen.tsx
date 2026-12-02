// ==============================================================================
// ELARIS — BRANDED LOADING IDENTITY
// ==============================================================================

import React from 'react';
import { ElarisLogo } from './ElarisLogo';

export const BrandLoadingScreen: React.FC<{ message?: string }> = ({
  message = 'Synchronizing workspace cadence...',
}) => {
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Subtle Ambient Pulse Ring */}
      <div className="absolute w-72 h-72 rounded-full bg-[#238636]/5 blur-3xl animate-pulse-subtle pointer-events-none" />

      {/* Layered Brand Identity */}
      <div className="relative z-10 flex flex-col items-center animate-fade-in">
        <ElarisLogo size="lg" showTagline={true} />

        {/* Minimal Animated Loading Line */}
        <div className="w-40 h-0.5 bg-[#181818] rounded-full overflow-hidden mt-6 relative">
          <div className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-[#238636] to-transparent animate-shimmer rounded-full" />
        </div>

        <p className="text-xs text-[#737373] font-mono mt-4 animate-pulse">
          {message}
        </p>
      </div>
    </div>
  );
};
