const VARIANTS = {
  primary:
    'bg-[#2F7552] text-white hover:bg-[#265D42] border border-[#2F7552] shadow-[0_1px_2px_rgba(24,33,28,0.08)]',
  secondary:
    'bg-white text-[#18211C] hover:bg-[#F5F8F6] border border-[#DCE3DF]',
  soft:
    'bg-[#EFF8F3] text-[#265D42] hover:bg-[#E1F2E9] border border-[#DCEFE4]',
  lavender:
    'bg-[#F5F3FD] text-[#59449E] hover:bg-[#EAE4FA] border border-[#E2DAF7]',
  ghost:
    'bg-transparent text-[#4E5D55] hover:bg-[#F2F5F3] hover:text-[#18211C] border border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
  md: 'px-4 py-2 text-sm rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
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
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
