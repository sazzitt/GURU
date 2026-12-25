const VARIANTS = {
  primary:
    'bg-gradient-to-br from-[#34B861]/82 to-[#228246]/82 text-white border border-[#9CF4BA]/48 backdrop-blur-md shadow-[0_8px_20px_-6px_rgba(30,130,68,0.52),inset_0_1px_0_rgba(255,255,255,0.36)] hover:from-[#3BC96B]/92 hover:to-[#27944F]/92',
  secondary:
    'bg-[#101E17]/38 text-white border border-white/38 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-4px_rgba(0,0,0,0.32)] hover:bg-white/22 hover:border-white/58',
  soft:
    'bg-[#2A9C56]/28 text-[#B2FAD0] border border-[#7CF0A6]/44 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] hover:bg-[#2A9C56]/44',
  lavender:
    'bg-[#7C63D1]/28 text-[#E4DBFF] border border-[#CFC2FF]/44 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] hover:bg-[#7C63D1]/44',
  ghost:
    'bg-transparent text-white/85 border border-transparent hover:bg-white/16 hover:text-white',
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
