import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ArrowRight, Mail, Lock, User, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setRegError('Please provide a name or handle.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setRegError('Please provide a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setRegError('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await register(trimmedEmail, password, trimmedName);
      if (res.error) {
        setRegError(res.error);
        error('Registration error', res.error);
      } else {
        success('Account created successfully');
        navigate('/onboarding');
      }
    } catch (err: unknown) {
      const e = err as Error;
      const msg = e.message || 'Registration failed';
      setRegError(msg);
      error('Registration failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col justify-center items-center p-4 relative overflow-hidden select-none">
      {/* Subtle Ambient Glow with CSS Keyframe Drift */}
      <div
        className="absolute top-1/3 left-1/2 w-[540px] h-[540px] bg-[#238636] rounded-full blur-[140px] pointer-events-none animate-ambient-drift"
        aria-hidden="true"
      />

      <div className="w-full max-w-md relative z-10 space-y-6 animate-auth-entrance">
        {/* Brand Header */}
        <div className="text-center flex flex-col items-center">
          <ElarisLogo size="lg" showTagline={true} />
        </div>

        {/* Main Registration Card */}
        <GlassCard elevated className="p-6 sm:p-8 border-[#292929] bg-[#101010] shadow-[0_16px_48px_rgba(0,0,0,0.85)]">
          {regError && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
              <span className="leading-snug">{regError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Display Name Field */}
            <div className="w-full flex flex-col gap-1.5">
              <label htmlFor="reg-name" className="text-xs font-medium text-[#A1A1A1]">
                Your Name or Handle
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#737373] pointer-events-none flex items-center">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="reg-name"
                  type="text"
                  placeholder="e.g. Alex Vance"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (regError) setRegError(null);
                  }}
                  required
                  autoFocus
                  autoComplete="name"
                  className="w-full bg-[#141414] hover:bg-[#181818] focus:bg-[#181818] text-[#F5F5F5] placeholder-[#737373] text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#292929] transition-all duration-150 outline-none focus:border-[#484848] focus:ring-1 focus:ring-[#484848]"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="w-full flex flex-col gap-1.5">
              <label htmlFor="reg-email" className="text-xs font-medium text-[#A1A1A1]">
                Email Address
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#737373] pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (regError) setRegError(null);
                  }}
                  required
                  autoComplete="email"
                  className="w-full bg-[#141414] hover:bg-[#181818] focus:bg-[#181818] text-[#F5F5F5] placeholder-[#737373] text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#292929] transition-all duration-150 outline-none focus:border-[#484848] focus:ring-1 focus:ring-[#484848]"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="w-full flex flex-col gap-1.5">
              <label htmlFor="reg-password" className="text-xs font-medium text-[#A1A1A1]">
                Password (min. 6 characters)
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#737373] pointer-events-none flex items-center">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (regError) setRegError(null);
                  }}
                  required
                  autoComplete="new-password"
                  className="w-full bg-[#141414] hover:bg-[#181818] focus:bg-[#181818] text-[#F5F5F5] placeholder-[#737373] text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#292929] transition-all duration-150 outline-none focus:border-[#484848] focus:ring-1 focus:ring-[#484848]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-[#737373] hover:text-[#F5F5F5] transition-colors p-0.5"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2 h-11"
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create Account
            </Button>
          </form>
        </GlassCard>

        {/* Login Link */}
        <p className="text-center text-xs text-[#737373]">
          Already have an account?{' '}
          <NavLink to="/login" className="text-[#F5F5F5] hover:underline font-medium ml-1">
            Sign in
          </NavLink>
        </p>
      </div>
    </div>
  );
};
