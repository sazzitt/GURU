export function PageHeader({ eyebrow, title, description, actions, badge }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#3D8E66]">
              {eyebrow}
            </p>
            {badge}
          </div>
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#18211C] sm:text-[28px] sm:leading-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-[#607067] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
