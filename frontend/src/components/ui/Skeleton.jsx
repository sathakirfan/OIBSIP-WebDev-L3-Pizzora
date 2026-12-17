export function PizzaCardSkeleton() {
  return (
    <div className="bg-brand-surface rounded-3xl border border-brand-black/10 overflow-hidden shadow-card animate-pulse">
      <div className="h-52 w-full bg-brand-black/10" />
      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 bg-brand-black/10 rounded-full" />
          <div className="h-4 w-12 bg-brand-black/10 rounded-full" />
        </div>
        <div className="h-6 w-3/4 bg-brand-black/10 rounded-lg" />
        <div className="space-y-2">
          <div className="h-3.5 w-full bg-brand-black/10 rounded" />
          <div className="h-3.5 w-5/6 bg-brand-black/10 rounded" />
        </div>
        <div className="pt-3 flex items-center justify-between">
          <div className="h-6 w-16 bg-brand-black/10 rounded-lg" />
          <div className="h-9 w-28 bg-brand-black/10 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
