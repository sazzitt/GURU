import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHeader({ title, subtitle, actionLabel, actionTo, right }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-base font-semibold tracking-tight text-[#18211C]">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-[#78877F]">{subtitle}</p>}
      </div>
      {right ? (
        right
      ) : actionLabel && actionTo ? (
        <Link
          to={actionTo}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#2F7552] transition-colors hover:bg-[#EFF8F3]"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}
