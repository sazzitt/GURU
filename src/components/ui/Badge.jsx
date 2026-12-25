const VARIANT_STYLES = {
  sage: 'bg-[#E5F7EC]/30 text-[#0F4222] border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  lavender: 'bg-[#F0EBFE]/30 text-[#34216F] border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  skysoft: 'bg-[#E6F2FE]/30 text-[#163D6B] border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  neutral: 'bg-white/18 text-[#1A261F] border-white/44 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.50)]',
  amber: 'bg-[#FEF3DF]/36 text-[#603507] border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  rose: 'bg-[#FDEAEA]/36 text-[#6D1B1B] border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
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
