import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHeader({ title, subtitle, actionLabel, actionTo, right }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-base font-semibold tracking-tight text-[#16201B]">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-[#57675E]">{subtitle}</p>}
      </div>
      {right ? (
        right
      ) : actionLabel && actionTo ? (
        <Link
          to={actionTo}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/50 px-3 py-1 text-xs font-semibold text-[#1F753F] backdrop-blur-md transition-colors hover:bg-white/80"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}
