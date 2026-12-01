import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { LogoMark } from '../components/Logo';
import { Spinner } from '../components/ui';

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
    <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

// Plain-language versions of Firebase auth errors
const friendly = (err: unknown) => {
  const code = (err as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'That email and password do not match',
    'auth/wrong-password': 'That email and password do not match',
    'auth/user-not-found': 'No account uses that email',
    'auth/email-already-in-use': 'An account already uses that email. Sign in instead',
    'auth/weak-password': 'Use at least 6 characters for the password',
    'auth/invalid-email': 'That email address does not look right',
    'auth/too-many-requests': 'Too many attempts. Wait a minute and try again',
    'auth/popup-closed-by-user': 'The Google window was closed before signing in',
    'auth/network-request-failed': 'No connection. Check your internet and try again',
  };
  return map[code] || 'Something went wrong. Try again';
};

const afterSignIn = () => {
  // Return to the page that asked for sign-in
  if (localStorage.getItem('pending_tracker_redirect')) {
    localStorage.removeItem('pending_tracker_redirect');
    window.location.href = '/analyze';
  } else if (localStorage.getItem('pendingResumeData')) {
    window.location.href = '/templates';
  } else {
    window.location.href = '/dashboard';
  }
};

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState<'email' | 'google' | null>(null);
  const { login, signup, loginWithGoogle } = useAuth();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading('email');
    try {
      if (isLogin) await login(email, password);
      else await signup(email, password, name);
      afterSignIn();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setLoading(null);
    }
  };

  const google = async () => {
    setError('');
    setLoading('google');
    try {
      await loginWithGoogle();
      afterSignIn();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-[400px] animate-fade-in">
        <LogoMark size={36} />
        <h1 className="mt-6 text-[30px] tracking-[-0.02em]">{isLogin ? 'Sign in to TalentScore' : 'Create your account'}</h1>
        <p className="mt-2 text-[15px] text-neutral-600">
          {isLogin
            ? 'Your saved resumes, cover letters and tracker are in your account.'
            : 'Save resumes, cover letters and applications, and open them on any device.'}
        </p>

        {error && (
          <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-error-50 border border-error-200 px-3.5 py-2.5 text-sm text-error-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.5} />
            {error}
          </div>
        )}

        <button onClick={google} disabled={!!loading} className="btn-secondary w-full mt-8">
          {loading === 'google' ? <Spinner /> : <GoogleIcon />}
          Continue with Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-neutral-500">
          <span className="h-px flex-1 bg-neutral-900/10" />
          or with email
          <span className="h-px flex-1 bg-neutral-900/10" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          {!isLogin && (
            <label className="block">
              <span className="label">Name</span>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label className="block">
            <span className="label">Email</span>
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input
              className="field"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </label>
          <button type="submit" disabled={!!loading} className="btn-primary w-full !mt-6">
            {loading === 'email' && <Spinner />}
            {isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        {/* Google sign-in can create an account too, so this shows in both modes */}
        <p className="mt-4 text-xs leading-relaxed text-neutral-500">
          By continuing you agree to the{' '}
          <a href="/terms" className="text-neutral-700 underline underline-offset-2 decoration-neutral-900/25 hover:decoration-neutral-900">Terms</a>{' '}
          and confirm you have read the{' '}
          <a href="/privacy" className="text-neutral-700 underline underline-offset-2 decoration-neutral-900/25 hover:decoration-neutral-900">Privacy</a>{' '}
          page.
        </p>

        <p className="mt-6 text-sm text-neutral-600">
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-neutral-900 font-medium underline underline-offset-4 decoration-neutral-900/30 hover:decoration-neutral-900"
          >
            {isLogin ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthPage;
