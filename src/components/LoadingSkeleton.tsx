export function CardSkeleton() {
  return (
    <div className="animate-pulse bg-gray-800 rounded-xl p-6 space-y-4">
      <div className="h-4 bg-gray-700 rounded w-3/4"></div>
      <div className="h-4 bg-gray-700 rounded w-1/2"></div>
      <div className="h-8 bg-gray-700 rounded w-full"></div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 p-3">
          <div className="h-4 bg-gray-700 rounded w-8"></div>
          <div className="h-4 bg-gray-700 rounded flex-1"></div>
          <div className="h-4 bg-gray-700 rounded w-16"></div>
          <div className="h-4 bg-gray-700 rounded w-16"></div>
        </div>
      ))}
    </div>
  );
}

export function GameCardSkeleton() {
  return (
    <div className="animate-pulse bg-gray-800 rounded-xl p-4 space-y-3">
      <div className="flex justify-between items-center">
        <div className="h-6 bg-gray-700 rounded w-20"></div>
        <div className="h-4 bg-gray-700 rounded w-16"></div>
        <div className="h-6 bg-gray-700 rounded w-20"></div>
      </div>
      <div className="h-4 bg-gray-700 rounded w-full"></div>
    </div>
  );
}
