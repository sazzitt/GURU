/**
 * LEVEL UP 2027 — Bespoke 3D Swiss-Horology Medallion Emblem (Nano Banana 3)
 *
 * Uses exact pixel-measured 8-sided chamfered polygon coordinates matching the
 * brushed champagne-gold outer bezel (19.2%..80.8%, flat spans 36.5%..63.5%),
 * so the octagon floats cleanly with zero dark square background or fuzzy mask.
 */
const OCTAGON_CLIP =
  'polygon(36.5% 19.2%, 63.5% 19.2%, 80.8% 36.5%, 80.8% 63.5%, 63.5% 80.8%, 36.5% 80.8%, 19.2% 63.5%, 19.2% 36.5%)';

export function BrandLogo({ size = 40, variant = 'badge', className = '' }) {
  const isBare = variant === 'bare';
  // Medallion occupies 61.6% of the 1024x1024 source image -> 1 / 0.616 ≈ 1.623x fills the box edge-to-edge
  const imgSize = Math.round(size * 1.623);

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center select-none ${className}`}
      style={{
        width: size,
        height: size,
        filter: isBare
          ? 'drop-shadow(0 22px 44px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 24px rgba(255, 224, 150, 0.22)) drop-shadow(0 0 38px rgba(82, 225, 142, 0.28))'
          : 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5)) drop-shadow(0 0 12px rgba(92, 240, 149, 0.24))',
      }}
    >
      <img
        src="/levelup-logo.jpg"
        alt="LEVEL UP 2027 emblem"
        draggable="false"
        style={{
          width: imgSize,
          height: imgSize,
          maxWidth: 'none',
          clipPath: OCTAGON_CLIP,
          WebkitClipPath: OCTAGON_CLIP,
        }}
        className="pointer-events-none block object-cover object-center"
      />
    </div>
  );
}
