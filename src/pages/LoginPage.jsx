import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { NatureBackground } from '../components/layout/NatureBackground.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const HIGHLIGHTS = [
  'Single-user email & password authentication secured with bcrypt hashing',
  'JWT sessions delivered via strict HTTP-only cookies (zero tokens in JS storage)',
  'Rate-limited auth endpoints and user-scoped Express + Prisma MySQL APIs',
];

export function LoginPage() {
  const { isAuthenticated, isLoading, authStatus, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState([]);

  useEffect(() => {
    if (authStatus.registrationOpen === true) {
      setMode('register');
    } else if (authStatus.registrationOpen === false) {
      setMode('login');
    }
  }, [authStatus.registrationOpen]);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors([]);
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        await register({ email, password, fullName, timezone });
      } else {
        await login({ email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
      if (Array.isArray(err.details)) {
        setFieldErrors(err.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canRegister = authStatus.registrationOpen !== false;

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-12">
      <NatureBackground />
      {/* Left Frosted Glass Brand Panel */}
      <div className="relative z-10 hidden flex-col justify-between p-8 lg:col-span-6 lg:flex lg:p-10">
        <div className="card-surface flex h-full flex-col justify-between rounded-[32px] p-10">

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F7552] text-white shadow-sm">
            <Sparkles className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <p className="font-display text-base font-extrabold tracking-tight text-white leading-none">
              LEVEL UP
            </p>
            <p className="mt-1 text-[11px] font-bold tracking-[0.16em] text-[#7CF0A6] leading-none">
              2027
            </p>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <Badge variant="sage" dot>
            Phase 2 · Secure Auth & API
          </Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white leading-[1.15]">
            Design your most disciplined year with quiet clarity.
          </h1>
          <p className="text-[15px] leading-relaxed text-white/78">
            A private personal transformation workspace protected by server-side
            authentication and scoped strictly to your account.
          </p>

          <ul className="space-y-3 pt-2">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-white/86">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7CF0A6]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/24 pt-6 text-xs text-white/80">
          <span>LEVEL UP 2027 Workspace</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7CF0A6]" />
            HTTP-only Cookie Auth
          </span>
        </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-12 lg:col-span-6 lg:px-12">
        <div className="w-full max-w-[430px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden [text-shadow:0_2px_10px_rgba(0,0,0,0.65)]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2F7552] text-white">
              <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-base font-extrabold tracking-tight text-white">
                LEVEL UP
              </span>
              <span className="text-xs font-bold tracking-[0.14em] text-[#7CF0A6]">
                2027
              </span>
            </div>
          </div>

          <div className="card-surface rounded-[32px] p-7 sm:p-9">
            {/* Mode Switcher */}
            {canRegister && (
              <div className="mb-6 grid grid-cols-2 rounded-full border border-white/34 bg-white/12 p-1 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                    setFieldErrors([]);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'glass-pill-active'
                      : 'text-white/84 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setFieldErrors([]);
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'glass-pill-active'
                      : 'text-white/84 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                {mode === 'register' ? 'Claim your workspace' : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-sm text-white/76">
                {mode === 'register'
                  ? 'Single-user setup: register the owner account for this LEVEL UP 2027 instance.'
                  : 'Sign in with your registered email and password to continue.'}
              </p>
            </div>

            {!authStatus.apiReachable && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-white/36 bg-[#C48B2B]/26 backdrop-blur-sm px-3.5 py-2.5 text-xs text-[#FFE1A8]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Backend API is not running on port 4000. Configure MySQL in{' '}
                  <code className="font-semibold">server/.env</code>, then run{' '}
                  <code className="font-semibold">cd server; npm run dev</code>.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="mb-1.5 block text-xs font-semibold text-white/88"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/68" />
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-white/88"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/68" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-semibold text-white/88"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/68" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 8 chars, letters & numbers' : '••••••••'}
                    className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
                  />
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="space-y-1 rounded-xl border border-[#FFA3A3]/45 bg-[#C84A4A]/28 backdrop-blur-sm px-3.5 py-2.5 text-xs text-[#FFC9C9]"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span className="font-medium">{errorMsg}</span>
                  </div>
                  {fieldErrors.length > 0 && (
                    <ul className="ml-5 list-disc space-y-0.5">
                      {fieldErrors.map((f, idx) => (
                        <li key={idx}>{f.message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'register' ? 'Create Account & Sign In' : 'Sign In'}
              </Button>
            </form>

            {authStatus.hasUser && (
              <p className="mt-4 text-center text-[11px] text-white/70">
                Single-user mode active — new account registration is closed.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
