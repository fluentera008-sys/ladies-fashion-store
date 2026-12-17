import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Loader2, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + '/reset-password',
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setSent(true);
    setLoading(false);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      {sent ? (
        <div className="card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="mt-5 font-serif text-2xl">Check Your Email</h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-500">
            We sent a password reset link to <strong>{email}</strong>. The link expires in one hour.
          </p>
          <Link to="/login" className="btn-primary mt-7 w-full">Back to Sign In</Link>
        </div>
      ) : (
        <>
          <div className="text-center">
            <p className="section-eyebrow">Password Help</p>
            <h1 className="section-title mt-2">Reset Password</h1>
            <p className="mt-2 text-sm text-neutral-500">Enter your email and we will send you a reset link.</p>
          </div>
          <form onSubmit={submit} className="card mt-8 space-y-4 p-7">
            <div>
              <label className="label-text" htmlFor="email">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" required />
            </div>
            {error && <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><KeyRound className="w-4 h-4" /> Send Reset Link</>}
            </button>
            <p className="text-center text-xs text-neutral-500">
              Remembered it? <Link to="/login" className="font-medium text-amber-800 hover:underline">Sign in</Link>
            </p>
          </form>
        </>
      )}
    </div>
  );
}
