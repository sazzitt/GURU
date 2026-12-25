import { Card } from './Card.jsx';

const ACCENT_ICON_BG = {
  sage: 'bg-[#E5F7EC]/30 text-[#0F4222] border border-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  lavender: 'bg-[#F0EBFE]/30 text-[#34216F] border border-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  skysoft: 'bg-[#E6F2FE]/30 text-[#163D6B] border border-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]',
  neutral: 'bg-white/18 text-[#1A261F] border border-white/44 shadow-[inset_0_1px_0_rgba(255,255,255,0.50)]',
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
