export function Card({ children, className = '', hover = false, padding = 'p-5 sm:p-6' }) {
  return (
    <div
      className={`card-surface rounded-2xl ${padding} ${
        hover ? 'card-surface-hover' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
