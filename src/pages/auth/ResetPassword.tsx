import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError('');
    const next: Record<string, string> = {};
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (password !== confirm) next.confirm = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setServerError(
        error.message.includes('session')
          ? 'This reset link has expired or is invalid. Please request a new one.'
          : error.message
      );
      setLoading(false);
      return;
    }
    navigate('/account', { replace: true });
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <div className="text-center">
        <p className="section-eyebrow">Password Help</p>
        <h1 className="section-title mt-2">Choose a New Password</h1>
      </div>
      <form onSubmit={submit} className="card mt-8 space-y-4 p-7">
        <div>
          <label className="label-text" htmlFor="pw">New Password</label>
          <input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="At least 8 characters" required />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>
        <div>
          <label className="label-text" htmlFor="pw2">Confirm Password</label>
          <input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input-field" placeholder="Repeat your password" required />
          {errors.confirm && <p className="mt-1 text-xs text-red-600">{errors.confirm}</p>}
        </div>
        {serverError && <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ShieldCheck className="w-4 h-4" /> Update Password</>}
        </button>
        <p className="text-center text-xs text-neutral-500">
          <Link to="/forgot-password" className="font-medium text-amber-800 hover:underline">Request a new reset link</Link>
        </p>
      </form>
    </div>
  );
}
