import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export function UpcomingPhasePage({ phase, title, description }) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-8 sm:p-10 text-center shadow-soft space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-brand-orange/15 text-brand-orange text-xs font-bold uppercase tracking-wider">
          Scheduled for {phase}
        </span>
        <h1 className="font-display text-3xl font-bold text-brand-black">{title}</h1>
        <p className="text-sm text-brand-muted max-w-lg mx-auto">{description}</p>
        <div className="pt-3 flex flex-wrap justify-center gap-3">
          <Link to="/menu">
            <Button variant="primary">Explore Menu</Button>
          </Link>
          <Link to="/build-pizza">
            <Button variant="outline">Build Your Pizza</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
