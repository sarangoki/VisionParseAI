/**
 * Loading spinner with animated gradient ring.
 */

export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`${sizes[size]} relative`}>
        <div className={`${sizes[size]} rounded-full border-3 border-surface-200 dark:border-surface-700`} />
        <div
          className={`${sizes[size]} rounded-full border-3 border-transparent border-t-primary-500 border-r-primary-400 absolute inset-0`}
          style={{ animation: 'spin-slow 0.8s linear infinite' }}
        />
      </div>
      {text && (
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          {text}
        </p>
      )}
    </div>
  );
}

/**
 * Full-page loading state.
 */
export function PageLoader({ text = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <LoadingSpinner size="lg" text={text} />
    </div>
  );
}

/**
 * Skeleton placeholder for loading content.
 */
export function Skeleton({ width = '100%', height = '1rem', className = '' }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height }}
    />
  );
}
