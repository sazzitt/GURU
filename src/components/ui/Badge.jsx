const VARIANT_STYLES = {
  sage: 'bg-[#E5F7EC]/16 text-[#0C381C] border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  lavender: 'bg-[#F0EBFE]/16 text-[#2C1A62] border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  skysoft: 'bg-[#E6F2FE]/16 text-[#113259] border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  neutral: 'bg-white/8 text-[#131F18] border-white/34 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.40)]',
  amber: 'bg-[#FEF3DF]/18 text-[#522C05] border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  rose: 'bg-[#FDEAEA]/18 text-[#5E1616] border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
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
