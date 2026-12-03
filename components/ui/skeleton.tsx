export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-wine/8 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4 px-5 py-12">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
