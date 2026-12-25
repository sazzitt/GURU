const VARIANTS = {
  primary:
    'bg-gradient-to-br from-[#36B260]/90 to-[#27894A]/90 text-white border border-white/35 backdrop-blur-md shadow-[0_8px_20px_-6px_rgba(39,137,74,0.55),inset_0_1px_0_rgba(255,255,255,0.38)] hover:from-[#2FA156] hover:to-[#227A41]',
  secondary:
    'bg-white/32 text-[#121C16] border border-white/58 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.70),0_4px_12px_-4px_rgba(14,26,20,0.12)] hover:bg-white/52',
  soft:
    'bg-[#E4F7EB]/48 text-[#134D29] border border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.70)] hover:bg-[#D5F2E0]/65',
  lavender:
    'bg-[#EFE9FE]/48 text-[#3F2C7E] border border-white/60 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.70)] hover:bg-[#E4DBFD]/65',
  ghost:
    'bg-transparent text-[#2C3B33] border border-transparent hover:bg-white/32 hover:text-[#121C16]',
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
