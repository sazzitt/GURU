const BAR_COLORS = {
  sage: 'bg-gradient-to-r from-[#34B35E] to-[#27894A] shadow-[0_0_10px_rgba(52,179,94,0.35)]',
  lavender: 'bg-gradient-to-r from-[#9A82E8] to-[#7158C8] shadow-[0_0_10px_rgba(135,111,212,0.3)]',
  skysoft: 'bg-gradient-to-r from-[#5BA3EA] to-[#3B7AC2] shadow-[0_0_10px_rgba(76,143,212,0.3)]',
  ink: 'bg-[#3A4B42]/70',
};

const TRACK_COLORS = {
  sage: 'bg-white/15 border border-white/35',
  lavender: 'bg-white/15 border border-white/35',
  skysoft: 'bg-white/15 border border-white/35',
  ink: 'bg-white/12 border border-white/30',
};

export function ProgressBar({ value = 0, variant = 'sage', height = 'h-2.5', className = '' }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full backdrop-blur-sm ${TRACK_COLORS[variant] || TRACK_COLORS.sage} ${height} ${className}`}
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
