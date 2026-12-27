import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';

export default function Signup() {
  const { signup, loading } = useAuthStore();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await signup(name, email, password);
      navigate('/matches/demo');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not create account.');
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-xl border border-[#223044] bg-[#151E2B] p-7 animate-ball-pop">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#35D0A0] text-[#080B12]">
            <UserPlus className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-[#F5F7FA]">Create FAN account</h1>
            <p className="text-xs text-[#98A3B3]">Predict overs, chat live &amp; run AI reviews</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-[#FF5263]/40 bg-[#FF5263]/10 px-3.5 py-2.5 text-xs text-[#FF5263]">
            {error}
          </div>
        )}

        <div className="mb-5">
          <GoogleSignInButton
            text="signup_with"
            onSuccess={() => navigate('/matches/demo')}
            onError={setError}
          />
        </div>

        <div className="mb-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#687386]">
          <span className="h-px flex-1 bg-[#223044]" />
          <span>or sign up with email</span>
          <span className="h-px flex-1 bg-[#223044]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="kb-signup-name" className="mb-1.5 block text-xs font-medium text-[#98A3B3]">
              Display Name
            </label>
            <input
              id="kb-signup-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="kb-signup-email" className="mb-1.5 block text-xs font-medium text-[#98A3B3]">
              Email
            </label>
            <input
              id="kb-signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="kb-signup-password" className="mb-1.5 block text-xs font-medium text-[#98A3B3]">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <input
                id="kb-signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-lg border border-[#223044] bg-[#101722] px-3.5 py-2.5 pr-10 text-sm text-[#F5F7FA] placeholder-[#687386] focus:border-[#B6F23A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#687386] hover:text-[#F5F7FA]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B6F23A] px-4 py-2.5 text-sm font-bold text-[#080B12] hover:opacity-90 disabled:opacity-50 transition"
          >
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#98A3B3]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#B6F23A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
