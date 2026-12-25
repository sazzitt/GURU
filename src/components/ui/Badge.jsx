const VARIANT_STYLES = {
  sage: 'bg-[#E5F7EC]/48 text-[#134D29] border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
  lavender: 'bg-[#F0EBFE]/48 text-[#3F2C7E] border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
  skysoft: 'bg-[#E6F2FE]/48 text-[#1D4B7E] border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
  neutral: 'bg-white/32 text-[#25332B] border-white/55 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.60)]',
  amber: 'bg-[#FEF3DF]/56 text-[#72420C] border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
  rose: 'bg-[#FDEAEA]/56 text-[#802323] border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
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
