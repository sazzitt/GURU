import { Suspense, lazy, useCallback, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const LuxuryMedallion3D = lazy(() => import('./LuxuryMedallion3D.jsx'));

/**
 * "QUIET PRECISION" — Apple / Rolex / Stripe-grade Single-Take Login Intro.
 *  - `medallion` (2.15s): Macro-studio 3D watch reveal (procedural softbox reflections,
 *                         1024px Guilloché dial, CNC brushed emerald titanium & 18K gold).
 *  - `aperture`  (1.45s): Unbroken optical glide right through the sapphire crystal as
 *                         the obsidian studio dissolves smoothly into the live waterfall.
 *  - `waterfall` (1.05s): Calm unobstructed moment of live flowing water before cards settle.
 */
export function LoginIntroOverlay({ stage, onSkip, soundEnabled, onToggleSound }) {
  const [glFallback, setGlFallback] = useState(false);
  const handleFallback = useCallback(() => setGlFallback(true), []);

  if (stage === 'ready') return null;

  const isMedallion = stage === 'medallion';
  const isAperture = stage === 'aperture';
  const show3D = isMedallion || isAperture;

  return (
    <>
      {/* Velvet studio backdrop smoothly dissolving into the live waterfall video (zero hard cut!) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[24] bg-[#050d09] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMedallion
            ? 'duration-300 opacity-100'
            : isAperture
              ? 'duration-[1350ms] opacity-0'
              : 'duration-500 opacity-0'
        }`}
      />

      {/* True 3D Macro Watch Product Render (lazy-loaded) */}
      {show3D && !glFallback && (
        <Suspense fallback={<div aria-hidden="true" className="fixed inset-0 z-[26] bg-[#050d09]" />}>
          <LuxuryMedallion3D stage={stage} onFallback={handleFallback} />
        </Suspense>
      )}

      {/* Graceful minimal fallback if WebGL is unavailable */}
      {show3D && glFallback && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[26] flex items-center justify-center transition-all duration-1000 ${
            isAperture ? 'scale-150 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <img
            src="/levelup-logo.jpg"
            alt=""
            className="h-44 w-44 rounded-3xl object-cover shadow-2xl"
          />
        </div>
      )}

      {/* Click anywhere to skip */}
      {show3D && (
        <button
          type="button"
          onClick={onSkip}
          aria-label="Skip intro"
          className="fixed inset-0 z-[27] cursor-pointer bg-transparent"
        />
      )}

      {/* Ultra-restrained editorial wordmark sitting cleanly beneath the lifted 3D watch seal */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 bottom-[8.2vh] z-[29] flex flex-col items-center px-6 text-center transition-all ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isMedallion
            ? 'duration-700 opacity-100 translate-y-0'
            : 'duration-500 opacity-0 translate-y-2'
        }`}
      >
        <p className="font-display text-2xl font-semibold tracking-[0.34em] pl-[0.34em] text-white/95 sm:text-3xl">
          LEVEL UP
        </p>
        <p className="mt-2 font-display text-[12px] font-medium tracking-[0.52em] pl-[0.52em] text-[#DFC27E]/90">
          2027
        </p>
      </div>

      {/* Minimalist studio hairline progress + Sound & Skip controls */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-center justify-between px-6 pb-5 sm:px-9">
        <div className="h-[1px] w-24 overflow-hidden bg-white/18 sm:w-28">
          <div
            className="h-full bg-[#DFC27E] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: isMedallion ? '42%' : isAperture ? '78%' : '100%',
            }}
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute studio audio' : 'Enable studio audio'}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/22 bg-[#060E0A]/42 px-3 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/45 hover:text-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#DFC27E]" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound on' : 'Sound'}</span>
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="rounded-full border border-white/22 bg-[#060E0A]/42 px-3.5 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/45 hover:text-white cursor-pointer"
          >
            Skip
          </button>
        </div>
      </div>
    </>
  );
}
