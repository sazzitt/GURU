const TINT_CLASSES = {
  default: '',
  sage: 'card-surface-tint-sage',
  lavender: 'card-surface-tint-lavender',
  skysoft: 'card-surface-tint-skysoft',
};

export function Card({
  children,
  className = '',
  hover = false,
  padding = 'p-5 sm:p-6',
  tint = 'default',
}) {
  return (
    <div
      className={`card-surface rounded-[24px] ${TINT_CLASSES[tint] || ''} ${padding} ${
        hover ? 'card-surface-hover' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
