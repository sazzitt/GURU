export function PageHeader({ eyebrow, title, description, actions, badge }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between [text-shadow:0_2px_10px_rgba(0,0,0,0.52)]">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#8CF5B2]">
              {eyebrow}
            </p>
            {badge}
          </div>
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-[28px] sm:leading-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-white/76 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
