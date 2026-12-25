import { Card } from './Card.jsx';

const ACCENT_ICON_BG = {
  sage: 'bg-[#E5F7EC]/16 text-[#0C381C] border border-white/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  lavender: 'bg-[#F0EBFE]/16 text-[#2C1A62] border border-white/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  skysoft: 'bg-[#E6F2FE]/16 text-[#113259] border border-white/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.44)]',
  neutral: 'bg-white/8 text-[#131F18] border border-white/34 shadow-[inset_0_1px_0_rgba(255,255,255,0.40)]',
};

export function StatCard({
  icon: Icon,
  label,
  value,
  meta,
  accent = 'sage',
  badge,
  className = '',
}) {
  return (
    <Card
      hover
      tint={accent === 'neutral' ? 'default' : accent}
      padding="p-5"
      className={`flex flex-col justify-between gap-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-2xl backdrop-blur-md ${
            ACCENT_ICON_BG[accent] || ACCENT_ICON_BG.sage
          }`}
        >
          {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={2} />}
        </div>
        {badge}
      </div>
      <div>
        <p className="text-xs font-medium text-[#526259]">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-tight text-[#16201B] tabular-nums">
          {value}
        </p>
        {meta && <p className="mt-1 text-xs text-[#4F6057]">{meta}</p>}
      </div>
    </Card>
  );
}
