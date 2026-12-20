const BAR_COLORS = {
  sage: 'bg-[#3D8E66]',
  lavender: 'bg-[#7C67C4]',
  skysoft: 'bg-[#467FC0]',
  ink: 'bg-[#2C3A33]',
};

const TRACK_COLORS = {
  sage: 'bg-[#E9F3EE]',
  lavender: 'bg-[#F0ECFB]',
  skysoft: 'bg-[#EAF2FA]',
  ink: 'bg-[#ECEFED]',
};

export function ProgressBar({ value = 0, variant = 'sage', height = 'h-2', className = '' }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full ${TRACK_COLORS[variant] || TRACK_COLORS.sage} ${height} ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${BAR_COLORS[variant] || BAR_COLORS.sage}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
