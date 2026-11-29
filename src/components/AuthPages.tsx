import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { FlowmoLogo } from './FlowmoLogo';
import type { AuthView } from '../types';

interface AuthPagesProps {
  initialView?: AuthView;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  initialView = 'signin',
  onClose,
  onSuccess,
}) => {
  const [view, setView] = useState<AuthView>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!isFirebaseConfigured || !auth) {
      setError(
        'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env to enable sign-in, or continue in guest mode.'
      );
      return;
    }

    setLoading(true);
    try {
      if (view === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccess();
      } else if (view === 'signup') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        onSuccess();
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMessage('Password reset email sent. Check your inbox.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col relative px-6 py-6"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onClose}
          className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <FlowmoLogo size={28} />
          <span className="text-xl font-bold tracking-tight">Flowmo</span>
        </button>

        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to timer
        </button>
      </div>

      {/* Centered Auth Card */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-[380px]">
          <h1 className="text-3xl font-bold text-center mb-8">
            {view === 'signin'
              ? 'Sign In Now'
              : view === 'signup'
                ? 'Get started'
                : 'Reset Password'}
          </h1>

          {error && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-lg text-sm border"
              style={{
                backgroundColor: 'var(--danger-hover)',
                borderColor: 'var(--danger)',
                color: 'var(--danger)',
              }}
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-lg text-sm border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--accent-soft)',
                color: 'var(--text-primary)',
              }}
            >
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg text-sm outline-none border transition-colors focus:border-[var(--accent-soft)]"
                style={{
                  backgroundColor: 'transparent',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {view !== 'forgot' && (
              <div>
                <label className="block text-sm mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg text-sm outline-none border transition-colors focus:border-[var(--accent-soft)]"
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {view === 'signup' && (
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>
            )}

            {view === 'signin' && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setView('forgot');
                  }}
                  className="text-sm underline underline-offset-4 cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor:
                  view === 'signup' ? 'var(--bg-surface-hover)' : 'var(--accent-button)',
                color: view === 'signup' ? 'var(--text-primary)' : 'var(--accent-button-text)',
              }}
            >
              {loading
                ? 'Please wait...'
                : view === 'signin'
                  ? 'Sign In'
                  : view === 'signup'
                    ? 'Sign Up'
                    : 'Send Reset Link'}
            </button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: 'var(--text-secondary)' }}>
            {view === 'signin' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setView('signup');
                  }}
                  className="underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Sign up now
                </button>
              </>
            ) : (
              <>
                Have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setView('signin');
                  }}
                  className="underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Sign in now
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
