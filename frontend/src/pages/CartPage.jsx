import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Edit3,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { AVAILABLE_COUPONS, FREE_DELIVERY_THRESHOLD } from '../data/customizationOptions';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { DietaryMark } from '../components/ui/Badge';

export function CartPage() {
  const navigate = useNavigate();
  const {
    items,
    couponCode,
    subtotal,
    discount,
    deliveryFee,
    tax,
    total,
    appliedCoupon,
    couponMessage,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { showToast } = useToast();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = async (event) => {
    event.preventDefault();
    setCouponError('');
    const result = await applyCoupon(couponInput);
    if (!result.ok) {
      setCouponError(result.message);
      return;
    }
    showToast({
      title: 'Coupon Applied',
      message: result.message,
      type: 'success',
    });
    setCouponInput('');
  };

  const handleQuickApply = async (code) => {
    setCouponError('');
    const result = await applyCoupon(code);
    if (!result.ok) {
      setCouponError(result.message);
      showToast({
        title: 'Coupon Requirement',
        message: result.message,
        type: 'info',
      });
      return;
    }
    showToast({
      title: 'Coupon Applied',
      message: result.message,
      type: 'success',
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
            Review Your Order
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-black">
            Shopping Cart
          </h1>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3">
            <Link to="/menu">
              <Button variant="outline" size="sm">
                Continue Shopping
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearCart();
                showToast({
                  title: 'Cart Cleared',
                  message: 'All items removed from your bag.',
                  type: 'info',
                });
              }}
            >
              Clear Cart
            </Button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-8 space-y-6">
          <EmptyState
            icon={ShoppingBag}
            title="Your PIZZORA cart is empty"
            description="Add a signature wood-fired pizza from our menu or craft a custom pie in our 4-step builder."
            actionLabel="Browse Pizza Menu"
            onAction={() => navigate('/menu')}
          />
          <div className="text-center">
            <Link
              to="/build-pizza"
              className="text-sm font-semibold text-brand-orange hover:underline"
            >
              Or Build Your Own Pizza →
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* CART ITEMS LIST */}
          <div className="lg:col-span-7 space-y-4">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.div
                  key={item.itemKey}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-brand-surface rounded-3xl border border-brand-black/10 p-4 sm:p-5 shadow-card flex flex-col sm:flex-row gap-4"
                >
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    className="w-full sm:w-28 h-40 sm:h-28 rounded-2xl object-cover shrink-0 bg-brand-black"
                  />

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <DietaryMark isVegetarian={item.isVegetarian} />
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
                              {item.category}
                            </span>
                          </div>
                          <h2 className="font-display text-lg font-bold text-brand-black">
                            {item.name}
                          </h2>
                        </div>
                        <span className="font-display text-lg font-bold text-brand-black shrink-0">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>

                      {item.customization && (
                        <div className="mt-2.5 rounded-2xl bg-brand-cream/70 border border-brand-black/10 p-3 text-xs space-y-1">
                          <p>
                            <strong className="text-brand-black">Base:</strong>{' '}
                            <span className="text-brand-muted">
                              {item.customization.base?.name}
                            </span>
                          </p>
                          <p>
                            <strong className="text-brand-black">Sauce:</strong>{' '}
                            <span className="text-brand-muted">
                              {item.customization.sauce?.name}
                            </span>
                          </p>
                          <p>
                            <strong className="text-brand-black">Cheese:</strong>{' '}
                            <span className="text-brand-muted">
                              {item.customization.cheese?.name}
                            </span>
                          </p>
                          <p>
                            <strong className="text-brand-black">Veggies:</strong>{' '}
                            <span className="text-brand-muted">
                              {item.customization.vegetables?.length
                                ? item.customization.vegetables.map((v) => v.name).join(', ')
                                : 'None'}
                            </span>
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() => updateQuantity(item.itemKey, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg border border-brand-black/15 flex items-center justify-center hover:border-brand-orange transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => updateQuantity(item.itemKey, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg border border-brand-black/15 flex items-center justify-center hover:border-brand-orange transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs text-brand-muted ml-1">
                          (₹{item.price} each)
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.customization && (
                          <Link
                            to={`/build-pizza?edit=${encodeURIComponent(item.itemKey)}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-cream border border-brand-black/10 text-xs font-semibold text-brand-black hover:border-brand-orange hover:text-brand-orange transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit Customization
                          </Link>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => {
                            removeItem(item.itemKey);
                            showToast({
                              title: 'Removed',
                              message: `${item.name} removed from cart.`,
                              type: 'info',
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-brand-error hover:bg-brand-error/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* PRICE SUMMARY & COUPONS */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            {/* Coupons Box */}
            <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-brand-orange" />
                <h2 className="font-display text-lg font-bold text-brand-black">
                  Promo &amp; Discount Coupons
                </h2>
              </div>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <label htmlFor="coupon-input" className="sr-only">
                  Coupon code
                </label>
                <input
                  id="coupon-input"
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    setCouponError('');
                  }}
                  placeholder="Enter code (e.g. PIZZORA20)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm uppercase font-mono focus:border-brand-orange focus:bg-white transition-colors"
                />
                <Button type="submit" variant="secondary" size="md">
                  Apply
                </Button>
              </form>

              {couponError && (
                <p className="text-xs text-brand-error font-medium">{couponError}</p>
              )}

              {appliedCoupon && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-success/10 border border-brand-success/25 px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-bold text-brand-success">{appliedCoupon.code}</span>{' '}
                    <span className="text-brand-text">— {appliedCoupon.description}</span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Remove coupon"
                    className="text-brand-muted hover:text-brand-error"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {!appliedCoupon && couponCode && couponMessage && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {couponMessage}
                </p>
              )}

              <div className="pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted mb-2">
                  Available Coupons
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.values(AVAILABLE_COUPONS).map((coupon) => (
                    <button
                      key={coupon.code}
                      type="button"
                      onClick={() => handleQuickApply(coupon.code)}
                      className="text-xs px-3 py-1.5 rounded-xl border border-dashed border-brand-orange/50 bg-brand-orange/5 text-brand-orange-dark font-semibold hover:bg-brand-orange hover:text-white transition-colors"
                    >
                      {coupon.code}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Order Totals */}
            <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-soft space-y-4">
              <h2 className="font-display text-xl font-bold text-brand-black">
                Bill Summary
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-brand-muted">Subtotal</span>
                  <span className="font-semibold text-brand-black">₹{subtotal}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-brand-success font-medium">
                    <span>Coupon Discount ({appliedCoupon?.code})</span>
                    <span>-₹{discount}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-brand-muted">Delivery Charge</span>
                  <span className="font-semibold text-brand-black">
                    {deliveryFee === 0 ? (
                      <span className="text-brand-success">FREE</span>
                    ) : (
                      `₹${deliveryFee}`
                    )}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-brand-muted">GST Tax (5%)</span>
                  <span className="font-semibold text-brand-black">₹{tax}</span>
                </div>

                {deliveryFee > 0 && subtotal < FREE_DELIVERY_THRESHOLD && (
                  <p className="text-[11px] text-brand-muted bg-brand-cream/80 rounded-xl px-3 py-2 border border-brand-black/5">
                    Add ₹{FREE_DELIVERY_THRESHOLD - subtotal} more for automatic free delivery, or apply{' '}
                    <strong>HOTCRUST</strong> above ₹499.
                  </p>
                )}

                <div className="pt-3 border-t border-brand-black/10 flex justify-between items-center">
                  <span className="font-display text-lg font-bold text-brand-black">
                    Grand Total
                  </span>
                  <span className="font-display text-2xl font-bold text-brand-orange">
                    ₹{total}
                  </span>
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </aside>
        </div>
      )}
    </motion.div>
  );
}
