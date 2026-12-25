import { useEffect, useState } from 'react';

/**
 * Full-bleed looping nature video backdrop behind our frosted glassmorphism UI.
 * Falls back seamlessly to the ambient CSS gradient when reduced motion is
 * preferred or while the video buffers.
 */
export function NatureBackground() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return (
    <div className="glass-backdrop" aria-hidden="true">
      {!reducedMotion && (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onCanPlay={() => setReady(true)}
          className={`absolute inset-0 z-[1] h-full w-full object-cover transition-opacity duration-700 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <source src="/nature-bg.mp4" type="video/mp4" />
        </video>
      )}
      {/* Soft atmospheric scrim so glass cards pop & typography stays crisp */}
      <div className="nature-video-scrim" />
    </div>
  );
}
