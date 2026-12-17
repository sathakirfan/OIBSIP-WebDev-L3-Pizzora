import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, ChefHat, Database, Flame, Wheat } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { checkBackendHealth } from '../services/api';

export function AboutPage() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    checkBackendHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth(null));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange">
            Our Craft &amp; Kitchen
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-brand-black leading-tight">
            Slow Fermentation Meets Real-Time Kitchen Precision.
          </h1>
          <p className="text-base text-brand-muted leading-relaxed">
            PIZZORA began with two convictions: extraordinary pizza starts with 48-hour cold-fermented dough and hand-crushed Italian tomatoes, and ordering it online should feel just as transparent as watching the pizzaiolo work the peel.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/menu">
              <Button variant="primary">Browse Pizza Menu</Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline">Visit or Contact Us</Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[2rem] overflow-hidden shadow-xl border border-brand-black/10 aspect-[4/3] bg-brand-black">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80"
            alt="PIZZORA kitchen dining space"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: Wheat,
            title: 'Tipo 00 Sourdough',
            text: 'Hydrated at 68% and fermented for two full days for airy, digestible crusts.',
          },
          {
            icon: Flame,
            title: '450°C Stone Deck',
            text: '90-second intense bake locks in moisture while charring the outer rim.',
          },
          {
            icon: ChefHat,
            title: 'Zero-Guesswork Inventory',
            text: 'Real-time kitchen ingredient tracking guarantees freshness on every pie.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card"
            >
              <div className="w-11 h-11 rounded-2xl bg-brand-orange/15 text-brand-orange flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-brand-black mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-brand-muted leading-relaxed">{item.text}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl bg-brand-surface border border-brand-black/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-black text-white flex items-center justify-center">
            <Database className="w-5 h-5 text-brand-orange" />
          </div>
          <div>
            <p className="font-display font-bold text-brand-black">
              Platform Kitchen Status
            </p>
            <p className="text-xs text-brand-muted">
              {health?.data?.database?.connected
                ? `Connected to ${health.data.database.name} (${health.data.environment})`
                : 'Backend API status checked from /api/health'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-brand-success">
          <CheckCircle2 className="w-4 h-4" />
          <span>{health ? 'API Online' : 'Standalone Preview Mode'}</span>
        </div>
      </div>
    </motion.div>
  );
}
