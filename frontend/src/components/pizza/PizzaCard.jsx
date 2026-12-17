import { motion } from 'framer-motion';
import { Flame, Plus, Star, Eye } from 'lucide-react';
import { Badge, DietaryMark } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export function PizzaCard({ pizza, onInspect, index = 0 }) {
  const { addItem } = useCart();
  const { showToast } = useToast();

  const handleAddToCart = (event) => {
    event.stopPropagation();
    if (!pizza.isAvailable) return;
    addItem(pizza, 1);
    showToast({
      title: 'Added to Cart',
      message: `${pizza.name} is ready in your order bag.`,
      type: 'success',
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.24) }}
      whileHover={{ y: -4 }}
      onClick={() => onInspect?.(pizza)}
      className="group cursor-pointer bg-brand-surface rounded-3xl border border-brand-black/10 overflow-hidden shadow-card hover:shadow-soft transition-shadow flex flex-col justify-between"
    >
      <div>
        <div className="relative h-52 overflow-hidden bg-brand-black">
          <ImageWithFallback
            src={pizza.image}
            alt={pizza.name}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              !pizza.isAvailable ? 'opacity-50 grayscale' : ''
            }`}
          />

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {pizza.isBestSeller && (
              <Badge tone="orange" className="bg-brand-orange text-white border-none shadow-sm">
                <Flame className="w-3 h-3" />
                Best Seller
              </Badge>
            )}
            {!pizza.isAvailable && (
              <Badge tone="error" className="bg-brand-error text-white border-none">
                Sold Out
              </Badge>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect?.(pizza);
            }}
            aria-label={`View details for ${pizza.name}`}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-brand-surface/90 text-brand-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-brand-orange hover:text-white"
          >
            <Eye className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-brand-black/80 backdrop-blur text-white text-xs font-semibold flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-brand-orange fill-brand-orange" />
            <span>{pizza.rating.toFixed(1)}</span>
            <span className="text-white/60">({pizza.reviewCount})</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
              {pizza.category}
            </span>
            <DietaryMark isVegetarian={pizza.isVegetarian} />
          </div>

          <h3 className="font-display text-lg font-bold text-brand-black group-hover:text-brand-orange transition-colors line-clamp-1">
            {pizza.name}
          </h3>

          <p className="text-sm text-brand-muted mt-1.5 line-clamp-2 leading-relaxed">
            {pizza.description}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-brand-black/5">
        <div>
          <span className="text-xs text-brand-muted block">Price</span>
          <span className="text-lg font-bold text-brand-black">₹{pizza.price}</span>
        </div>

        <Button
          size="sm"
          variant={pizza.isAvailable ? 'secondary' : 'outline'}
          disabled={!pizza.isAvailable}
          onClick={handleAddToCart}
          className="group-hover:bg-brand-orange group-hover:text-white"
        >
          <Plus className="w-4 h-4" />
          {pizza.isAvailable ? 'Add to Cart' : 'Unavailable'}
        </Button>
      </div>
    </motion.article>
  );
}
