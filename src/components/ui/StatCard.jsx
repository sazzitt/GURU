import { Card } from './Card.jsx';

const ACCENT_ICON_BG = {
  sage: 'bg-[#EFF8F3] text-[#2F7552]',
  lavender: 'bg-[#F5F3FD] text-[#6651AD]',
  skysoft: 'bg-[#F0F6FC] text-[#3467A3]',
  neutral: 'bg-[#F2F5F3] text-[#4E5D55]',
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
    <Card hover padding="p-5" className={`flex flex-col justify-between gap-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            ACCENT_ICON_BG[accent] || ACCENT_ICON_BG.sage
          }`}
        >
          {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={2} />}
        </div>
        {badge}
      </div>
      <div>
        <p className="text-xs font-medium text-[#78877F]">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-tight text-[#18211C] tabular-nums">
          {value}
        </p>
        {meta && <p className="mt-1 text-xs text-[#64736B]">{meta}</p>}
      </div>
    </Card>
  );
}
