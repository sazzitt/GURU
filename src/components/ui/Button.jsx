const VARIANTS = {
  primary:
    'bg-gradient-to-br from-[#36B260] to-[#27894A] text-white border border-white/30 shadow-[0_8px_20px_-6px_rgba(39,137,74,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] hover:from-[#2FA156] hover:to-[#227A41]',
  secondary:
    'bg-white/55 text-[#16201B] border border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_12px_-4px_rgba(24,38,31,0.08)] hover:bg-white/78',
  soft:
    'bg-[#E4F7EB]/75 text-[#1B6136] border border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-[#D5F2E0]/85',
  lavender:
    'bg-[#EFE9FE]/75 text-[#513B99] border border-white/75 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-[#E4DBFD]/85',
  ghost:
    'bg-transparent text-[#3D4E45] border border-transparent hover:bg-white/45 hover:text-[#16201B]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-full gap-1.5',
  md: 'px-4 py-2 text-sm rounded-full gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-full gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
