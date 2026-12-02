import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/ui/GlassCard';
import { Input } from '@/ui/Input';
import { Button } from '@/ui/Button';
import { useToast } from '@/context/ToastContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Lock } from 'lucide-react';
import { ElarisLogo } from '@/components/ui/ElarisLogo';

export const ResetPasswordPage: React.FC = () => {
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      error('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (updateError) throw updateError;
      }
      success('Password updated successfully');
      navigate('/login');
    } catch (err: unknown) {
      const e = err as Error;
      error('Failed to update password', e.message);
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
            Choose New Password
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1">
            Set your new secure password to restore access.
          </p>
        </div>

        <GlassCard elevated className="p-6 sm:p-8 border-[#292929] shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="New Password"
              type="password"
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Confirm New Password"
              type="password"
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full mt-2"
              size="lg"
              isLoading={isLoading}
            >
              Update Password
            </Button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
};
