import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  User,
  Wallet,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createOrderApi,
  createPaymentOrderApi,
  recordPaymentFailureApi,
  verifyPaymentApi,
} from '../services/shopApi';
import { loadRazorpayScript } from '../utils/razorpayLoader';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  street: z.string().trim().min(5, 'Street / Flat / Building address is required'),
  landmark: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  paymentMethod: z.enum(['razorpay', 'cod']),
  deliveryNotes: z.string().trim().max(250, 'Notes cannot exceed 250 characters').optional(),
});

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, discount, deliveryFee, tax, total, appliedCoupon, refreshCart } =
    useCart();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState('');
  const [pendingRazorpayOrder, setPendingRazorpayOrder] = useState(null);
  const [launchingPayment, setLaunchingPayment] = useState(false);

  const defaultAddr =
    user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0] || null;

  const {
    register,
    watch,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      street: defaultAddr?.street || '',
      landmark: defaultAddr?.landmark || '',
      city: defaultAddr?.city || 'Bengaluru',
      state: defaultAddr?.state || 'Karnataka',
      postalCode: defaultAddr?.postalCode || '',
      paymentMethod: 'razorpay',
      deliveryNotes: '',
    },
  });

  useEffect(() => {
    if (!user) return;
    const saved =
      user.addresses?.find((a) => a.isDefault) || user.addresses?.[0] || null;
    reset({
      fullName: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      street: saved?.street || '',
      landmark: saved?.landmark || '',
      city: saved?.city || 'Bengaluru',
      state: saved?.state || 'Karnataka',
      postalCode: saved?.postalCode || '',
      paymentMethod: 'razorpay',
      deliveryNotes: '',
    });
  }, [user, reset]);

  const selectedPaymentMethod = watch('paymentMethod');

  const launchRazorpayCheckout = async (order) => {
    setLaunchingPayment(true);
    setServerError('');

    try {
      const paymentRes = await createPaymentOrderApi(order._id);
      const paymentOrder = paymentRes.data.paymentOrder;

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setServerError('Unable to load Razorpay Checkout script. Check your internet connection.');
        setLaunchingPayment(false);
        return;
      }

      const options = {
        key: paymentOrder.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'PIZZORA',
        description: `Order ${paymentOrder.orderNumber}`,
        order_id: paymentOrder.razorpayOrderId,
        prefill: paymentOrder.prefill,
        theme: { color: '#FF6B2C' },
        modal: {
          ondismiss: async () => {
            setLaunchingPayment(false);
            await recordPaymentFailureApi({
              orderId: order._id,
              razorpay_order_id: paymentOrder.razorpayOrderId,
              reason: 'Checkout closed by customer',
            }).catch(() => {});
            showToast({
              title: 'Payment Cancelled',
              message: 'You can retry Razorpay payment whenever you are ready.',
              type: 'info',
            });
          },
        },
        handler: async (response) => {
          try {
            await verifyPaymentApi({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshCart();
            showToast({
              title: 'Payment Verified!',
              message: `Order ${order.orderNumber} is confirmed and sent to the kitchen.`,
              type: 'success',
            });
            navigate(`/orders/${order._id}/track`, { replace: true });
          } catch (err) {
            setServerError(
              err.response?.data?.message || 'Payment verification failed on server.'
            );
            setLaunchingPayment(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (failureResp) => {
        setLaunchingPayment(false);
        const reason = failureResp?.error?.description || 'Razorpay payment failed';
        await recordPaymentFailureApi({
          orderId: order._id,
          razorpay_order_id: paymentOrder.razorpayOrderId,
          reason,
        }).catch(() => {});
        setServerError(`Payment failed: ${reason}. You can retry below.`);
      });

      rzp.open();
    } catch (err) {
      setLaunchingPayment(false);
      setServerError(
        err.response?.data?.message || 'Unable to initiate Razorpay payment order.'
      );
    }
  };

  const onSubmit = async (formData) => {
    setServerError('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    const payload = {
      customerInfo: {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
      },
      deliveryAddress: {
        street: formData.street,
        landmark: formData.landmark || '',
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
      },
      paymentMethod: formData.paymentMethod,
      couponCode: appliedCoupon?.code || '',
      deliveryNotes: formData.deliveryNotes || '',
      items: items.map((item) =>
        item.customization
          ? {
              isCustom: true,
              quantity: item.quantity,
              customization: {
                baseId: item.customization.base?.id,
                sauceId: item.customization.sauce?.id,
                cheeseId: item.customization.cheese?.id,
                vegetableIds: (item.customization.vegetables || []).map((v) => v.id),
              },
            }
          : {
              productId: item.productId,
              isCustom: false,
              quantity: item.quantity,
            }
      ),
    };

    try {
      const res = await createOrderApi(payload);
      const order = res.data.order;

      if (order.paymentMethod === 'cod') {
        await refreshCart();
        showToast({
          title: 'Order Placed!',
          message: `Order ${order.orderNumber} received by the kitchen.`,
          type: 'success',
        });
        navigate(`/orders/${order._id}/track`, { replace: true });
      } else {
        setPendingRazorpayOrder(order);
        await launchRazorpayCheckout(order);
      }
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to place order.');
    }
  };

  if (items.length === 0 && !pendingRazorpayOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="No items to checkout"
          description="Your cart is currently empty. Add pizzas before proceeding to checkout."
          actionLabel="Explore Menu"
          onAction={() => navigate('/menu')}
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
    >
      <div className="mb-8">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Cart
        </Link>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-black">
          Checkout
        </h1>
        <p className="text-sm sm:text-base text-brand-muted mt-1">
          All item prices, discounts, tax, and delivery totals are computed and verified on our backend.
        </p>
      </div>

      {!isAuthenticated && (
        <div className="mb-6 rounded-2xl border border-brand-orange/30 bg-brand-orange/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-brand-black">
            <strong>Sign in required:</strong> Log in or create an account to save your order and track it live.
          </p>
          <Link to="/login" state={{ from: '/checkout' }}>
            <Button size="sm" variant="primary">
              Sign In to Continue
            </Button>
          </Link>
        </div>
      )}

      {isAuthenticated && !user?.isVerified && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-amber-950">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Email verification required:</strong> Please verify your email in your profile before placing orders.
            </span>
          </div>
          <Link to="/profile">
            <Button size="sm" variant="secondary">
              Go to Profile
            </Button>
          </Link>
        </div>
      )}

      {pendingRazorpayOrder ? (
        <div className="max-w-2xl mx-auto bg-brand-surface rounded-3xl border border-brand-black/10 p-6 sm:p-8 shadow-soft space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-orange/15 text-brand-orange text-xs font-bold uppercase">
            Razorpay Test Mode Checkout
          </span>
          <h2 className="font-display text-2xl font-bold text-brand-black">
            Order {pendingRazorpayOrder.orderNumber} Ready for Payment
          </h2>
          <p className="text-sm text-brand-muted">
            Server-verified payable total:{' '}
            <strong className="text-brand-black">₹{pendingRazorpayOrder.totalAmount}</strong>.
          </p>
          {serverError && (
            <div
              role="alert"
              className="rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-xs font-medium text-brand-error"
            >
              {serverError}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              loading={launchingPayment}
              onClick={() => launchRazorpayCheckout(pendingRazorpayOrder)}
            >
              <CreditCard className="w-4 h-4" />
              Pay ₹{pendingRazorpayOrder.totalAmount} with Razorpay
            </Button>
            <Link to={`/orders/${pendingRazorpayOrder._id}/track`}>
              <Button variant="outline">View Order Status</Button>
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-7 space-y-6">
            {serverError && (
              <div
                role="alert"
                className="rounded-2xl border border-brand-error/30 bg-brand-error/10 px-4 py-3 text-sm font-medium text-brand-error"
              >
                {serverError}
              </div>
            )}

            {/* Customer Information */}
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-brand-black/10">
                <User className="w-5 h-5 text-brand-orange" />
                <h2 className="font-display text-xl font-bold text-brand-black">
                  Customer Information
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-semibold text-brand-black mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    {...register('fullName')}
                    className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-brand-error mt-1">{errors.fullName.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-semibold text-brand-black mb-1.5">
                    Contact Number *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    {...register('phone')}
                    className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                  />
                  {errors.phone && (
                    <p className="text-xs text-brand-error mt-1">{errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="checkout-email" className="block text-xs font-semibold text-brand-black mb-1.5">
                  Email Address *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  {...register('email')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {errors.email && (
                  <p className="text-xs text-brand-error mt-1">{errors.email.message}</p>
                )}
              </div>
            </section>

            {/* Delivery Address */}
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-brand-black/10">
                <MapPin className="w-5 h-5 text-brand-orange" />
                <h2 className="font-display text-xl font-bold text-brand-black">
                  Delivery Address
                </h2>
              </div>

              <div>
                <label htmlFor="checkout-street" className="block text-xs font-semibold text-brand-black mb-1.5">
                  Flat / House No., Building, Street *
                </label>
                <input
                  id="checkout-street"
                  type="text"
                  placeholder="Flat 402, Artisan Heights, 100 Feet Road"
                  {...register('street')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
                {errors.street && (
                  <p className="text-xs text-brand-error mt-1">{errors.street.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-landmark" className="block text-xs font-semibold text-brand-black mb-1.5">
                  Landmark (Optional)
                </label>
                <input
                  id="checkout-landmark"
                  type="text"
                  {...register('landmark')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="checkout-city" className="block text-xs font-semibold text-brand-black mb-1.5">
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    {...register('city')}
                    className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                  />
                  {errors.city && (
                    <p className="text-xs text-brand-error mt-1">{errors.city.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-state" className="block text-xs font-semibold text-brand-black mb-1.5">
                    State *
                  </label>
                  <input
                    id="checkout-state"
                    type="text"
                    {...register('state')}
                    className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                  />
                  {errors.state && (
                    <p className="text-xs text-brand-error mt-1">{errors.state.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-pin" className="block text-xs font-semibold text-brand-black mb-1.5">
                    PIN Code *
                  </label>
                  <input
                    id="checkout-pin"
                    type="text"
                    placeholder="560038"
                    {...register('postalCode')}
                    className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                  />
                  {errors.postalCode && (
                    <p className="text-xs text-brand-error mt-1">{errors.postalCode.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="checkout-notes" className="block text-xs font-semibold text-brand-black mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  {...register('deliveryNotes')}
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm focus:border-brand-orange focus:bg-white transition-colors"
                />
              </div>
            </section>

            {/* Payment Method */}
            <section className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-brand-black/10">
                <CreditCard className="w-5 h-5 text-brand-orange" />
                <h2 className="font-display text-xl font-bold text-brand-black">
                  Payment Method
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label
                  className={`cursor-pointer rounded-2xl p-4 border-2 transition-all flex items-start gap-3 ${
                    selectedPaymentMethod === 'razorpay'
                      ? 'border-brand-orange bg-brand-orange/5'
                      : 'border-brand-black/10 hover:border-brand-black/25'
                  }`}
                >
                  <input
                    type="radio"
                    value="razorpay"
                    {...register('paymentMethod')}
                    className="mt-1 accent-brand-orange"
                  />
                  <div>
                    <p className="font-display font-bold text-sm text-brand-black">
                      Razorpay (Test Mode)
                    </p>
                    <p className="text-xs text-brand-muted mt-0.5">
                      UPI, Credit/Debit Cards, NetBanking with signature verification.
                    </p>
                  </div>
                </label>

                <label
                  className={`cursor-pointer rounded-2xl p-4 border-2 transition-all flex items-start gap-3 ${
                    selectedPaymentMethod === 'cod'
                      ? 'border-brand-orange bg-brand-orange/5'
                      : 'border-brand-black/10 hover:border-brand-black/25'
                  }`}
                >
                  <input
                    type="radio"
                    value="cod"
                    {...register('paymentMethod')}
                    className="mt-1 accent-brand-orange"
                  />
                  <div>
                    <p className="font-display font-bold text-sm text-brand-black flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-brand-orange" />
                      Pay on Delivery
                    </p>
                    <p className="text-xs text-brand-muted mt-0.5">
                      Pay cash or UPI scanner when your hot order arrives.
                    </p>
                  </div>
                </label>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-soft space-y-5">
            <h2 className="font-display text-xl font-bold text-brand-black border-b border-brand-black/10 pb-3">
              Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)} items)
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.itemKey}
                  className="flex items-start justify-between gap-3 text-sm pb-2.5 border-b border-brand-black/5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-black">
                      {item.quantity} × {item.name}
                    </p>
                    {item.customization && (
                      <p className="text-[11px] text-brand-muted mt-0.5">
                        {item.customization.base?.name}, {item.customization.sauce?.name},{' '}
                        {item.customization.cheese?.name}
                        {item.customization.vegetables?.length
                          ? ` + ${item.customization.vegetables.length} veggies`
                          : ''}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-brand-black shrink-0">
                    ₹{item.price * item.quantity}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm pt-1">
              <div className="flex justify-between">
                <span className="text-brand-muted">Subtotal</span>
                <span className="font-semibold">₹{subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand-success font-medium">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-brand-muted">Delivery Charge</span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-muted">Tax (5% GST)</span>
                <span className="font-semibold">₹{tax}</span>
              </div>
              <div className="pt-3 border-t border-brand-black/10 flex justify-between items-center">
                <span className="font-display text-lg font-bold text-brand-black">
                  Total Payable
                </span>
                <span className="font-display text-2xl font-bold text-brand-orange">
                  ₹{total}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-brand-cream/80 border border-brand-black/10 p-3 flex items-start gap-2.5 text-xs text-brand-muted">
              <ShieldCheck className="w-4 h-4 text-brand-success shrink-0 mt-0.5" />
              <span>
                Server-side price validation &amp; Razorpay HMAC signature verification protect every payment.
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              disabled={!isAuthenticated || !user?.isVerified}
              className="w-full"
            >
              <Lock className="w-4 h-4" />
              {selectedPaymentMethod === 'razorpay'
                ? `Create Order & Proceed (₹${total})`
                : `Place Pay-on-Delivery Order (₹${total})`}
            </Button>
          </aside>
        </form>
      )}
    </motion.div>
  );
}
