import { Clock, Flame, Plus, Star } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge, DietaryMark } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ImageWithFallback } from '../ui/ImageWithFallback';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export function PizzaDetailModal({ pizza, isOpen, onClose }) {
  const { addItem } = useCart();
  const { showToast } = useToast();

  if (!pizza) return null;

  const handleAdd = () => {
    if (!pizza.isAvailable) return;
    addItem(pizza, 1);
    showToast({
      title: 'Added to Cart',
      message: `${pizza.name} added to your cart.`,
      type: 'success',
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={pizza.name} maxWidth="max-w-2xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl overflow-hidden bg-brand-black aspect-[4/3]">
          <ImageWithFallback
            src={pizza.image}
            alt={pizza.name}
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center flex-wrap gap-2 mb-3">
              <DietaryMark isVegetarian={pizza.isVegetarian} />
              <Badge tone="orange">{pizza.category}</Badge>
              {pizza.isBestSeller && (
                <Badge tone="black">
                  <Flame className="w-3 h-3 text-brand-orange" />
                  Best Seller
                </Badge>
              )}
            </div>

            <p className="text-sm text-brand-text leading-relaxed mb-4">
              {pizza.description}
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {pizza.tags?.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2.5 py-1 rounded-lg bg-brand-cream border border-brand-black/10 text-brand-muted font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-brand-cream/70 border border-brand-black/10 text-xs">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-brand-orange fill-brand-orange" />
                <div>
                  <span className="font-bold text-brand-black">{pizza.rating.toFixed(1)}</span>{' '}
                  <span className="text-brand-muted">({pizza.reviewCount} reviews)</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-orange" />
                <span className="font-medium text-brand-black">{pizza.prepTimeMins} mins bake</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-brand-black/10 flex items-center justify-between">
            <div>
              <span className="text-xs text-brand-muted block">Total Price</span>
              <span className="font-display text-2xl font-bold text-brand-black">
                ₹{pizza.price}
              </span>
            </div>
            <Button
              variant="primary"
              disabled={!pizza.isAvailable}
              onClick={handleAdd}
            >
              <Plus className="w-4 h-4" />
              {pizza.isAvailable ? 'Add to Cart' : 'Currently Unavailable'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
