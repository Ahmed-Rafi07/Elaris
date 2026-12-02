import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { GlassCard } from '@/ui/GlassCard';
import { Button } from '@/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ArrowRight, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

export const LoginPage: React.FC = () => {
  const { login, isOfflineMode } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(trimmedEmail, password);
      if (res.error) {
        setAuthError(res.error);
        error('Authentication failed', res.error);
      } else {
        success('Welcome back to ELARIS');
        navigate('/app/dashboard');
      }
    } catch (err: unknown) {
      const e = err as Error;
      const msg = e.message || 'Login error occurred';
      setAuthError(msg);
      error('Login error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuthError(null);
    setIsLoading(true);
    try {
      await login('alex@lifesync.internal', 'demo123456');
      success('Logged in with Demo Workspace');
      navigate('/app/dashboard');
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message || 'Failed to open demo workspace');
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

        {/* Main Authentication Card */}
        <GlassCard elevated className="p-6 sm:p-8 border-[#292929] bg-[#101010] shadow-[0_16px_48px_rgba(0,0,0,0.85)]">
          {/* Error Banner */}
          {authError && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
              <span className="leading-snug">{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="w-full flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-xs font-medium text-[#A1A1A1]">
                Email Address
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#737373] pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  required
                  autoFocus
                  autoComplete="email"
                  className="w-full bg-[#141414] hover:bg-[#181818] focus:bg-[#181818] text-[#F5F5F5] placeholder-[#737373] text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#292929] transition-all duration-150 outline-none focus:border-[#484848] focus:ring-1 focus:ring-[#484848]"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="w-full flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-medium text-[#A1A1A1]">
                  Password
                </label>
                <NavLink
                  to="/forgot-password"
                  className="text-xs text-[#737373] hover:text-[#F5F5F5] transition-colors"
                >
                  Forgot password?
                </NavLink>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3 text-[#737373] pointer-events-none flex items-center">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  required
                  autoComplete="current-password"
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
              Sign In
            </Button>
          </form>

          {/* Quick Demo Workspace Access */}
          <div className="mt-6 pt-5 border-t border-[#292929] text-center space-y-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleDemoLogin}
              disabled={isLoading}
              className="w-full text-xs h-9"
            >
              Quick Test: Open Demo Workspace
            </Button>

            {isOfflineMode && (
              <p className="text-[11px] text-[#737373] font-mono">
                Local Workspace active. Add Supabase keys to .env to connect cloud database.
              </p>
            )}
          </div>
        </GlassCard>

        {/* Register link */}
        <p className="text-center text-xs text-[#737373]">
          Don't have an account?{' '}
          <NavLink to="/register" className="text-[#F5F5F5] hover:underline font-medium ml-1">
            Create an account
          </NavLink>
        </p>
      </div>
    </div>
  );
};
