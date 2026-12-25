const VARIANTS = {
  primary:
    'bg-gradient-to-br from-[#36B260]/68 to-[#27894A]/68 text-white border border-white/36 backdrop-blur-md shadow-[0_8px_20px_-6px_rgba(39,137,74,0.46),inset_0_1px_0_rgba(255,255,255,0.42)] hover:from-[#2FA156]/84 hover:to-[#227A41]/84',
  secondary:
    'bg-white/8 text-[#0B150F] border border-white/36 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.46),0_4px_12px_-4px_rgba(8,18,13,0.14)] hover:bg-white/20',
  soft:
    'bg-[#E4F7EB]/16 text-[#0C381C] border border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.46)] hover:bg-[#D5F2E0]/30',
  lavender:
    'bg-[#EFE9FE]/16 text-[#2C1A62] border border-white/38 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.46)] hover:bg-[#E4DBFD]/30',
  ghost:
    'bg-transparent text-[#16231B] border border-transparent hover:bg-white/12 hover:text-[#0B150F]',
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
