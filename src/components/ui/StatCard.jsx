import { Card } from './Card.jsx';

const ACCENT_ICON_BG = {
  sage: 'bg-[#289652]/28 text-[#8CF5B2] border border-[#7CF0A6]/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]',
  lavender: 'bg-[#7C63D1]/28 text-[#DDD4FF] border border-[#CFC2FF]/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]',
  skysoft: 'bg-[#3C86CE]/28 text-[#A6D8FF] border border-[#8CC8FF]/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]',
  neutral: 'bg-white/14 text-white border border-white/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]',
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
        <p className="text-xs font-medium text-white/82">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
          {value}
        </p>
        {meta && <p className="mt-1 text-xs text-white/82">{meta}</p>}
      </div>
    </Card>
  );
}
