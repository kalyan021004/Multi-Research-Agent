import clsx from 'clsx'
import GlassCard from './GlassCard'

export function Skeleton({ className, rounded = 'rounded-lg' }) {
  return <div className={clsx('skeleton', rounded, className)} />
}

export function SkeletonText({ lines = 3, className }) {
  const widths = ['w-full', 'w-[92%]', 'w-[84%]', 'w-[96%]', 'w-[70%]']
  return (
    <div className={clsx('space-y-2.5', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={clsx('h-3.5', widths[index % widths.length])} />
      ))}
    </div>
  )
}

/** Placeholder for the report panel. */
export function ReportSkeleton() {
  return (
    <div className="space-y-7" role="status" aria-label="Loading report">
      <div className="space-y-3">
        <Skeleton className="h-7 w-2/3" />
        <SkeletonText lines={4} />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-1/3" />
        <SkeletonText lines={5} />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-2/5" />
        <SkeletonText lines={3} />
      </div>
      <span className="sr-only">Loading report</span>
    </div>
  )
}

/** Placeholder for the live timeline. */
export function TimelineSkeleton({ items = 4 }) {
  return (
    <div className="space-y-5" role="status" aria-label="Loading timeline">
      {Array.from({ length: items }).map((_, index) => (
        <div key={index} className="flex gap-4">
          <div className="flex flex-col items-center">
            <Skeleton className="h-9 w-9" rounded="rounded-full" />
            {index < items - 1 && <Skeleton className="mt-2 h-12 w-0.5" rounded="rounded-full" />}
          </div>
          <div className="flex-1 space-y-2 pt-1.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading timeline</span>
    </div>
  )
}

/** Placeholder for the trace list. */
export function TraceSkeleton({ items = 5 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading trace">
      {Array.from({ length: items }).map((_, index) => (
        <GlassCard key={index} className="p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8" rounded="rounded-xl" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="ml-auto h-4 w-16" />
          </div>
          <SkeletonText lines={2} className="mt-4" />
        </GlassCard>
      ))}
      <span className="sr-only">Loading trace</span>
    </div>
  )
}

/** Placeholder for the source cards. */
export function SourceSkeleton({ items = 3 }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label="Loading sources">
      {Array.from({ length: items }).map((_, index) => (
        <GlassCard key={index} className="p-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-6 w-6" rounded="rounded-md" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <SkeletonText lines={2} className="mt-3.5" />
        </GlassCard>
      ))}
      <span className="sr-only">Loading sources</span>
    </div>
  )
}

/** Small inline spinner used inside buttons. */
export function Spinner({ className, size = 16 }) {
  return (
    <svg
      className={clsx('animate-spin', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default Skeleton
