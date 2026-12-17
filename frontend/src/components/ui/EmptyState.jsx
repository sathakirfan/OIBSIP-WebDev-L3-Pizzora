import { SearchX } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  icon: Icon = SearchX,
  title = 'Nothing found',
  description = 'Try adjusting your search or filter criteria.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="bg-brand-surface border border-brand-black/10 rounded-3xl p-10 text-center max-w-lg mx-auto shadow-card">
      <div className="w-14 h-14 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center mx-auto mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="font-display text-xl font-bold text-brand-black mb-2">{title}</h3>
      <p className="text-sm text-brand-muted mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
