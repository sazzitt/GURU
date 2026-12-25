const VARIANTS = {
  primary:
    'bg-gradient-to-br from-[#36B260]/80 to-[#27894A]/80 text-white border border-white/38 backdrop-blur-md shadow-[0_8px_20px_-6px_rgba(39,137,74,0.52),inset_0_1px_0_rgba(255,255,255,0.40)] hover:from-[#2FA156]/92 hover:to-[#227A41]/92',
  secondary:
    'bg-white/16 text-[#0E1812] border border-white/46 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.60),0_4px_12px_-4px_rgba(10,20,15,0.14)] hover:bg-white/34',
  soft:
    'bg-[#E4F7EB]/30 text-[#0F4222] border border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.60)] hover:bg-[#D5F2E0]/48',
  lavender:
    'bg-[#EFE9FE]/30 text-[#34216F] border border-white/50 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.60)] hover:bg-[#E4DBFD]/48',
  ghost:
    'bg-transparent text-[#202E26] border border-transparent hover:bg-white/20 hover:text-[#0E1812]',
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
