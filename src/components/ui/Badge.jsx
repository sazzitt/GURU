const VARIANT_STYLES = {
  sage: 'bg-[#289652]/28 text-[#A6F7C2] border-[#7CF0A6]/40 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  lavender: 'bg-[#7C63D1]/28 text-[#E1D8FF] border-[#CFC2FF]/40 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  skysoft: 'bg-[#3C86CE]/28 text-[#C4E4FF] border-[#8CC8FF]/40 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  neutral: 'bg-white/14 text-white/90 border-white/30 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  amber: 'bg-[#C48B2B]/30 text-[#FFE1A8] border-[#FFD28A]/42 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
  rose: 'bg-[#C84A4A]/30 text-[#FFC9C9] border-[#FFA3A3]/42 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
};

export function Badge({ children, variant = 'neutral', className = '', dot = false }) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight whitespace-nowrap ${styles} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85" />}
      {children}
    </span>
  );
}

export function getPillarBadgeVariant(pillar) {
  switch (pillar) {
    case 'Physical':
    case 'Fitness':
      return 'sage';
    case 'Mental':
      return 'lavender';
    case 'AI/ML':
    case 'AI_ML':
      return 'skysoft';
    case 'College':
    case 'Academic':
      return 'neutral';
    default:
      return 'neutral';
  }
}
