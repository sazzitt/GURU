const VARIANT_STYLES = {
  sage: 'bg-[#EFF8F3] text-[#265D42] border-[#DCEFE4]',
  lavender: 'bg-[#F5F3FD] text-[#59449E] border-[#E5DDF8]',
  skysoft: 'bg-[#F0F6FC] text-[#2E5E96] border-[#D9E8F7]',
  neutral: 'bg-[#F2F5F3] text-[#4E5D55] border-[#E3E9E5]',
  amber: 'bg-[#FDF6EB] text-[#8E5A16] border-[#F4E3C5]',
  rose: 'bg-[#FCF1F1] text-[#9A3A3A] border-[#F3DADA]',
};

export function Badge({ children, variant = 'neutral', className = '', dot = false }) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight whitespace-nowrap ${styles} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

export function getPillarBadgeVariant(pillar) {
  switch (pillar) {
    case 'Physical':
      return 'sage';
    case 'Mental':
      return 'lavender';
    case 'AI/ML':
      return 'skysoft';
    case 'College':
      return 'neutral';
    default:
      return 'neutral';
  }
}
