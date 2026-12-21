const VARIANT_STYLES = {
  sage: 'bg-[#E5F7EC]/75 text-[#1B6136] border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]',
  lavender: 'bg-[#F0EBFE]/75 text-[#513B99] border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]',
  skysoft: 'bg-[#E6F2FE]/75 text-[#255A94] border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]',
  neutral: 'bg-white/55 text-[#3D4E45] border-white/70 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]',
  amber: 'bg-[#FEF3DF]/80 text-[#865011] border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]',
  rose: 'bg-[#FDEAEA]/80 text-[#962F2F] border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]',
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
