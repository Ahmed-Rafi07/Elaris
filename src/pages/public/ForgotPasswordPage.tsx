import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { GlassCard } from '@/ui/GlassCard';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { useToast } from '@/context/ToastContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { ArrowLeft, Mail } from 'lucide-react';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

export const ForgotPasswordPage: React.FC = () => {
  const { success, error } = useToast();
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) throw resetError;
      }
      setIsSent(true);
      success('Password reset link sent to your email');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to send reset link', e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-md relative z-10 space-y-6 animate-fade-in">
        <div className="text-center flex flex-col items-center">
          <ElarisLogo size="md" showTagline={true} />
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F5F5F5] tracking-tight mt-4">
            Reset Password
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1">
            Enter your email to receive recovery instructions.
          </p>
        </div>

        <GlassCard elevated className="p-6 sm:p-8 border-[#292929] shadow-2xl">
          {isSent ? (
            <div className="text-center space-y-4 py-4">
              <p className="text-sm text-[#A1A1A1]">
                If an account exists for <strong className="text-[#F5F5F5]">{email}</strong>, a reset email has been dispatched.
              </p>
              <NavLink to="/login">
                <Button variant="secondary" className="w-full">
                  Return to Sign In
                </Button>
              </NavLink>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Registered Email"
                type="email"
                placeholder="name@domain.com"
                leftIcon={<Mail className="w-4 h-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full mt-2"
                size="lg"
                isLoading={isLoading}
              >
                Send Reset Link
              </Button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-[#292929] text-center">
            <NavLink
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs text-[#737373] hover:text-[#F5F5F5] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </NavLink>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
