import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { NatureBackground } from '../components/layout/NatureBackground.jsx';
import { LoginIntroOverlay } from '../components/auth/LoginIntroOverlay.jsx';
import { StudioAudioEngine } from '../components/auth/StudioAudio.js';
import { useAuth } from '../context/AuthContext.jsx';

const PILLARS = [
  { label: 'Physical', dot: '#8CF5B2' },
  { label: 'Mental', dot: '#CFC2FF' },
  { label: 'College', dot: '#F4F7F5' },
  { label: 'AI/ML', dot: '#8CC8FF' },
  { label: 'Hackathons', dot: '#FFE082' },
];

const STAGE_TIMINGS = {
  medallion: { next: 'aperture', ms: 2600 },
  aperture: { next: 'waterfall', ms: 1450 },
  waterfall: { next: 'ready', ms: 1050 },
};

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
  const [introRun, setIntroRun] = useState(0);
  const [enteringApp, setEnteringApp] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioRef = useRef(null);

  // Single-take studio flow: 'medallion' -> 'aperture' -> 'waterfall' -> 'ready'
  const [introStage, setIntroStage] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'ready';
    }
    return 'medallion';
  });

  useEffect(() => () => audioRef.current?.dispose?.(), []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !soundEnabled) return;
    if (introStage === 'medallion') audio.playMedallion();
    else if (introStage === 'aperture') audio.playAperture();
    else if (introStage === 'ready') audio.playSettle();
  }, [introStage, introRun, soundEnabled]);

  const handleToggleSound = useCallback(() => {
    if (!audioRef.current) audioRef.current = new StudioAudioEngine();
    const next = !soundEnabled;
    const ok = audioRef.current.setEnabled(next);
    if (ok && next) {
      if (introStage === 'medallion') audioRef.current.playMedallion();
      else if (introStage === 'aperture') audioRef.current.playAperture();
    }
    setSoundEnabled(ok);
  }, [introStage, soundEnabled]);

  // Subtle living bezel sheen & gentle depth response (direct DOM updates = zero re-renders)
  const heroCardRef = useRef(null);
  const heroSheenRef = useRef(null);
  const authSheenRef = useRef(null);

  useEffect(() => {
    const step = STAGE_TIMINGS[introStage];
    if (!step) return undefined;
    const timer = setTimeout(() => setIntroStage(step.next), step.ms);
    return () => clearTimeout(timer);
  }, [introStage, introRun]);

  const handleSkipIntro = useCallback(() => {
    setIntroStage('ready');
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroRun((n) => n + 1);
    setIntroStage('medallion');
  }, []);

  // Esc skips intro; R replays anytime outside inputs
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && introStage !== 'ready') {
        setIntroStage('ready');
      } else if (
        (e.key === 'r' || e.key === 'R') &&
        introStage === 'ready' &&
        !e.metaKey && !e.ctrlKey && !e.altKey &&
        !e.target?.closest?.('input, textarea, select')
      ) {
        setIntroRun((n) => n + 1);
        setIntroStage('medallion');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [introStage]);

  const handleHeroMove = useCallback((e) => {
    const el = heroCardRef.current;
    if (!el || introStage !== 'ready') return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 3.0;
    const ry = (px - 0.5) * 3.4;
    el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    if (heroSheenRef.current) {
      heroSheenRef.current.style.opacity = '1';
      heroSheenRef.current.style.background = `radial-gradient(460px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,248,228,0.14), transparent 60%)`;
    }
  }, [introStage]);

  const handleHeroLeave = useCallback(() => {
    if (heroCardRef.current) {
      heroCardRef.current.style.transform = 'perspective(1400px) rotateX(0deg) rotateY(0deg)';
    }
    if (heroSheenRef.current) heroSheenRef.current.style.opacity = '0';
  }, []);

  const handleAuthMove = useCallback((e) => {
    if (!authSheenRef.current || introStage !== 'ready') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    authSheenRef.current.style.opacity = '1';
    authSheenRef.current.style.background = `radial-gradient(360px circle at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(255,255,255,0.09), transparent 62%)`;
  }, [introStage]);

  const handleAuthLeave = useCallback(() => {
    if (authSheenRef.current) authSheenRef.current.style.opacity = '0';
  }, []);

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
      setEnteringApp(true);
      await new Promise((resolve) => setTimeout(resolve, 420));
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
  const isReady = introStage === 'ready';

  return (
    <div className="relative min-h-screen overflow-hidden lg:grid lg:grid-cols-12">
      <NatureBackground />

      <LoginIntroOverlay
        key={introRun}
        stage={introStage}
        onSkip={handleSkipIntro}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Left Showcase Card — weighted Apple-grade optical glide */}
      <div
        className={`relative z-10 hidden p-8 lg:col-span-6 lg:flex lg:p-10 transition-opacity duration-500 ${
          enteringApp ? 'opacity-0' : ''
        } ${isReady ? 'qp-hero-settle' : 'opacity-0 pointer-events-none'}`}
      >
        <div
          ref={heroCardRef}
          onMouseMove={handleHeroMove}
          onMouseLeave={handleHeroLeave}
          style={{ transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[32px] border border-white/30 shadow-[0_28px_70px_-16px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.36)] will-change-transform ${
            isReady ? 'qp-glass-sheen' : ''
          }`}
        >
          <img
            src="/login-hero.jpg"
            alt="Ascending stone staircase toward a misty emerald ridge at dawn"
            className={`absolute inset-0 h-full w-full object-cover object-[55%_32%] ${
              isReady ? 'qp-hero-media' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0A1610]/45 via-transparent to-[#08120D]/82" />
          <div
            ref={heroSheenRef}
            className="pointer-events-none absolute inset-0 z-[5] opacity-0 transition-opacity duration-300"
          />

          <div
            style={{ '--d': '140ms' }}
            className={`relative z-10 flex items-center justify-between p-8 ${isReady ? 'qp-fade-up' : 'opacity-0'}`}
          >
            <div className="flex items-center gap-3">
              <BrandLogo size={44} />
              <div>
                <p className="font-display text-base font-extrabold tracking-tight text-white leading-none drop-shadow">
                  LEVEL UP
                </p>
                <p className="mt-1 text-[11px] font-bold tracking-[0.16em] text-[#8CF5B2] leading-none">
                  2027
                </p>
              </div>
            </div>
            <Badge variant="neutral">2027 Edition</Badge>
          </div>

          <div className="relative z-10 space-y-4 p-8">
            <div className="space-y-1.5">
              <h1
                style={{ '--d': '200ms' }}
                className={`font-display text-3xl font-bold tracking-tight text-white leading-tight drop-shadow sm:text-4xl ${
                  isReady ? 'qp-fade-up' : 'opacity-0'
                }`}
              >
                Step by step. Every day.
              </h1>
              <p
                style={{ '--d': '260ms' }}
                className={`text-sm text-white/82 ${isReady ? 'qp-fade-up' : 'opacity-0'}`}
              >
                Your personal space for discipline, clarity, and growth.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {PILLARS.map((pillar, idx) => (
                <span
                  key={pillar.label}
                  style={{ '--d': `${300 + idx * 45}ms` }}
                  className={`inline-flex items-center gap-1.5 rounded-full border border-white/28 bg-[#0C1812]/42 px-3 py-1 text-[11px] font-medium text-white/92 backdrop-blur-md ${
                    isReady ? 'qp-fade-up' : 'opacity-0'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: pillar.dot }}
                  />
                  {pillar.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form — VisionOS frosted precision settle */}
      <div
        className={`relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-12 lg:col-span-6 lg:px-12 transition-opacity duration-500 ${
          enteringApp ? 'opacity-0 scale-[0.985]' : ''
        } ${isReady ? 'qp-auth-settle' : 'opacity-0 pointer-events-none'}`}
      >
        <div className="w-full max-w-[430px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden [text-shadow:0_2px_10px_rgba(0,0,0,0.65)]">
            <BrandLogo size={38} />
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-base font-extrabold tracking-tight text-white">
                LEVEL UP
              </span>
              <span className="text-xs font-bold tracking-[0.14em] text-[#7CF0A6]">
                2027
              </span>
            </div>
          </div>

          <div
            onMouseMove={handleAuthMove}
            onMouseLeave={handleAuthLeave}
            className={`card-surface relative overflow-hidden rounded-[32px] p-7 sm:p-9 ${
              isReady ? 'qp-glass-sheen' : ''
            }`}
          >
            <div
              ref={authSheenRef}
              className="pointer-events-none absolute inset-0 z-[1] rounded-[32px] opacity-0 transition-opacity duration-300"
            />
            <div className="relative z-10">
              {canRegister && (
                <div
                  style={{ '--d': '180ms' }}
                  className={`mb-6 grid grid-cols-2 rounded-full border border-white/34 bg-white/12 p-1 backdrop-blur-sm ${
                    isReady ? 'qp-fade-up' : 'opacity-0'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                      setFieldErrors([]);
                    }}
                    className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                      mode === 'login' ? 'glass-pill-active' : 'text-white/84 hover:text-white'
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
                      mode === 'register' ? 'glass-pill-active' : 'text-white/84 hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              <div
                style={{ '--d': '220ms' }}
                className={`mb-6 ${isReady ? 'qp-fade-up' : 'opacity-0'}`}
              >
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
                  <div style={{ '--d': '260ms' }} className={isReady ? 'qp-fade-up' : 'opacity-0'}>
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
                        className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 transition-colors focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
                      />
                    </div>
                  </div>
                )}

                <div style={{ '--d': '280ms' }} className={isReady ? 'qp-fade-up' : 'opacity-0'}>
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
                      className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 transition-colors focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
                    />
                  </div>
                </div>

                <div style={{ '--d': '330ms' }} className={isReady ? 'qp-fade-up' : 'opacity-0'}>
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
                      className="w-full rounded-xl border border-white/34 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/62 transition-colors focus:border-[#34A85D]/70 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#34A85D]/18"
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

                <div style={{ '--d': '380ms' }} className={isReady ? 'qp-fade-up' : 'opacity-0'}>
                  <Button type="submit" disabled={submitting} className="w-full">
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {mode === 'register' ? 'Create Account & Sign In' : 'Sign In'}
                  </Button>
                </div>
              </form>

              {authStatus.hasUser && (
                <p
                  style={{ '--d': '430ms' }}
                  className={`mt-4 text-center text-[11px] text-white/70 ${
                    isReady ? 'qp-fade-up' : 'opacity-0'
                  }`}
                >
                  Single-user mode active — new account registration is closed.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Sound & Replay controls once settled */}
      {isReady && (
        <div className="fixed right-5 bottom-5 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            title={soundEnabled ? 'Mute studio audio' : 'Enable studio audio'}
            aria-label={soundEnabled ? 'Mute studio audio' : 'Enable studio audio'}
            className="inline-flex items-center justify-center rounded-full border border-white/22 bg-[#060E0A]/38 p-2 text-white/80 backdrop-blur-md transition-colors hover:border-white/45 hover:text-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#DFC27E]" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleReplayIntro}
            title="Replay intro (R)"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/22 bg-[#060E0A]/38 px-3 py-1.5 text-[11px] font-medium text-white/80 backdrop-blur-md transition-colors hover:border-white/45 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Replay
          </button>
        </div>
      )}
    </div>
  );
}
