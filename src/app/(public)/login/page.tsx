'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signInWithGoogle, authError, loading } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!email.trim()) {
      setLocalError('Please enter an admin email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    const success = await signIn(email.trim(), password);
    setIsSubmitting(false);

    if (success) {
      router.push('/admin');
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setIsGoogleSubmitting(true);
    const success = await signInWithGoogle();
    setIsGoogleSubmitting(false);

    if (success) {
      router.push('/admin');
    }
  };

  const displayError = localError || authError;

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-4 sm:px-6 py-12">
      <div className="w-full max-w-md p-8 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl flex flex-col gap-6 transition-colors duration-300">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Bot className="w-7 h-7 text-white font-bold" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-[var(--sys-text-primary)] font-mono tracking-tight mt-2">
            ADMIN COMMAND CENTER LOGIN
          </h1>
          <p className="text-xs text-[var(--sys-text-secondary)]">
            Authenticate to access unified vehicle teleoperation, live AI vision, and telemetry diagnostics.
          </p>
        </div>

        {/* Error Notification Alert */}
        {displayError && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs animate-shake">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{displayError}</span>
          </div>
        )}

        {/* Continue with Google Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isGoogleSubmitting || isSubmitting || loading}
          className="flex items-center justify-center gap-3 w-full py-2.5 px-4 bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded-xl text-xs font-semibold text-[var(--sys-text-primary)] shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGoogleSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
              <span>Connecting to Google Account...</span>
            </>
          ) : (
            <>
              {/* Google Authentic G Icon */}
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        {/* Divider with Text */}
        <div className="relative flex items-center justify-center my-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[var(--sys-border)]" />
          </div>
          <div className="relative px-3 bg-[var(--sys-bg-secondary)] text-[10px] uppercase font-mono font-bold text-[var(--sys-text-secondary)] tracking-wider">
            Or continue with email
          </div>
        </div>

        {/* Email/Password Form */}
        <form onSubmit={handleEmailLogin} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-mono font-medium text-slate-300">Admin Email</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@reckonbot.com"
                autoComplete="username"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-blue-500 transition-colors placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-mono font-medium text-slate-300">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute left-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete="current-password"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-blue-500 transition-colors placeholder:text-slate-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isGoogleSubmitting || loading}
            className="flex items-center justify-center gap-2 w-full py-3 mt-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating with Firebase...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Authenticate & Enter Command Center</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Security Notice */}
        <div className="text-center text-[11px] text-slate-500 font-mono border-t border-slate-800 pt-3">
          Secured by Firebase Authentication & OAuth 2.0
        </div>
      </div>
    </div>
  );
}
