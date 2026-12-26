import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ASSETS, BRAND_LOGO_URL, BRAND_NAME } from '../services/config';
import { AppImage } from '../components/AppImage';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#090a0c"
        d="M21.8 12.23c0-.72-.06-1.41-.18-2.07H12v3.92h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.5Z"
      />
      <path
        fill="#090a0c"
        d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#090a0c"
        d="M6.3 13.74a6 6 0 0 1 0-3.82V7.28H2.89a10 10 0 0 0 0 9.1l3.41-2.64Z"
      />
      <path
        fill="#090a0c"
        d="M12 5.73c1.5 0 2.84.51 3.9 1.52l2.92-2.92A10 10 0 0 0 2.89 7.28L6.3 9.92c.8-2.41 3.05-4.19 5.7-4.19Z"
      />
    </svg>
  );
}

export function SignupPage() {
  const { signUpWithEmail, signInWithGoogle } = usePlatform();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignUp = async () => {
    setError('');
    setSubmitting(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) navigate('/profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await signUpWithEmail(fullName, email, password);
      if (ok) navigate('/profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-6 relative border-r border-white/[0.08] overflow-hidden">
        <AppImage
          src={ASSETS.bgmiCard}
          alt="Dosti Esports competitive division"
          fallbackTitle="Dosti Esports"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090a0c] via-[#090a0c]/30 to-[#090a0c]/40" />
        <div className="absolute bottom-12 left-10 right-10">
          <p className="font-display text-4xl font-bold text-white leading-tight">
            Create your competitor profile.
          </p>
          <p className="mt-2 max-w-md text-sm text-zinc-300">
            Link your Free Fire UID or BGMI ID, register for official custom rooms, and track verified prize settlements.
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center px-4 sm:px-8 py-12">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="mt-5 flex items-center gap-2.5">
            <img
              src={BRAND_LOGO_URL}
              alt={`${BRAND_NAME} logo`}
              className="h-10 w-10 rounded-lg object-cover border border-white/[0.08]"
            />
            <span className="font-display text-lg font-bold text-white">{BRAND_NAME}</span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white">
            Create Account
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Register instantly with Google or create an account with email below.
          </p>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGoogleSignUp()}
            className="mt-6 w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors disabled:opacity-50"
          >
            <GoogleIcon />
            <span>{submitting ? 'Connecting...' : 'Continue with Google'}</span>
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-zinc-500">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span>or register with email</span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signupName" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Full Name
              </label>
              <input
                id="signupName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-lg border border-white/[0.1] bg-[#111317] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="signupEmail" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Email Address
              </label>
              <input
                id="signupEmail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="player@example.com"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-lg border border-white/[0.1] bg-[#111317] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="signupPassword" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="signupPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-lg border border-white/[0.1] bg-[#111317] pl-3.5 pr-11 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 top-0 flex h-[46px] w-11 items-center justify-center text-zinc-400 hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="signupConfirm" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="signupConfirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-lg border border-white/[0.1] bg-[#111317] pl-3.5 pr-11 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-0 top-0 flex h-[46px] w-11 items-center justify-center text-zinc-400 hover:text-white"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-lg border border-white/[0.14] bg-[#111317] text-sm font-medium text-zinc-100 hover:border-white/30 hover:bg-[#171a21] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating Account...' : 'Create Account with Email'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-400">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-[#e5b143] hover:text-[#f0c15a]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
