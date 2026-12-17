import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  MapPin,
  Package,
  Radio,
  Truck,
} from 'lucide-react';
import { fetchOrderTrackingApi } from '../services/shopApi';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const LIFECYCLE_STEPS = [
  { key: 'Order Received', label: 'Order Received', icon: Package },
  { key: 'In Kitchen', label: 'In Kitchen', icon: ChefHat },
  { key: 'Sent to Delivery', label: 'Sent to Delivery', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
];

export function OrderTrackingPage() {
  const { id } = useParams();
  const { socket, connected, joinOrderRoom, leaveOrderRoom } = useSocket();
  const { showToast } = useToast();
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchOrderTrackingApi(id)
      .then((res) => {
        if (!active) return;
        setTracking(res?.data?.tracking || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load order tracking.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!socket || !connected || !id) return undefined;

    joinOrderRoom(id);

    const handleStatusUpdate = (payload) => {
      if (payload.orderId !== id) return;

      setTracking((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          orderStatus: payload.orderStatus,
          paymentStatus: payload.paymentStatus || prev.paymentStatus,
          statusHistory: payload.statusHistory || prev.statusHistory,
          estimatedDeliveryAt: payload.estimatedDeliveryAt || prev.estimatedDeliveryAt,
        };
      });

      showToast({
        title: `Order Update: ${payload.orderStatus}`,
        message: `Order ${payload.orderNumber} moved to "${payload.orderStatus}".`,
        type: 'success',
      });
    };

    socket.on('order:statusUpdated', handleStatusUpdate);

    return () => {
      socket.off('order:statusUpdated', handleStatusUpdate);
      leaveOrderRoom(id);
    };
  }, [socket, connected, id, joinOrderRoom, leaveOrderRoom, showToast]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-brand-muted">
        Loading live order details...
      </div>
    );
  }

  if (error || !tracking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-brand-black">
          Order Unavailable
        </h1>
        <p className="text-sm text-brand-muted">{error}</p>
        <Link to="/dashboard">
          <Button variant="primary">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const currentStageIndex = Math.max(
    0,
    LIFECYCLE_STEPS.findIndex((step) => step.key === tracking.orderStatus)
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8"
    >
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold text-brand-orange uppercase">
              Order {tracking.orderNumber}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-brand-black mt-0.5">
              {tracking.orderStatus}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={connected ? 'success' : 'neutral'}>
              <Radio className={`w-3.5 h-3.5 ${connected ? 'animate-pulse' : ''}`} />
              {connected ? 'Live Tracking Active' : 'Connecting Live...'}
            </Badge>
            <Badge tone="orange">Payment: {tracking.paymentStatus}</Badge>
            {tracking.estimatedDeliveryAt && (
              <Badge tone="neutral">
                <Clock className="w-3.5 h-3.5" />
                Est. {new Date(tracking.estimatedDeliveryAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* 4-Stage Progress Stepper */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 sm:p-8 shadow-soft space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {LIFECYCLE_STEPS.map((stage, idx) => {
            const Icon = stage.icon;
            const reached = idx <= currentStageIndex;
            const isCurrent = idx === currentStageIndex;

            return (
              <div
                key={stage.key}
                className={`rounded-2xl p-4 border transition-all ${
                  isCurrent
                    ? 'border-brand-orange bg-brand-orange/10'
                    : reached
                    ? 'border-brand-success/30 bg-brand-success/5'
                    : 'border-brand-black/10 bg-brand-cream/40 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isCurrent
                        ? 'bg-brand-orange text-white'
                        : reached
                        ? 'bg-brand-success text-white'
                        : 'bg-brand-black/10 text-brand-muted'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-bold text-brand-muted">
                    0{idx + 1}
                  </span>
                </div>
                <p className="font-display font-bold text-sm text-brand-black">
                  {stage.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Status Timeline */}
        {tracking.statusHistory?.length > 0 && (
          <div className="pt-4 border-t border-brand-black/10">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted mb-3">
              Kitchen Activity Log
            </p>
            <div className="space-y-2">
              {[...tracking.statusHistory].reverse().map((entry, idx) => (
                <div
                  key={entry._id || idx}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-brand-black/5 last:border-none"
                >
                  <div>
                    <span className="font-semibold text-brand-black">{entry.status}</span>
                    {entry.note && <span className="text-brand-muted"> — {entry.note}</span>}
                  </div>
                  <span className="text-brand-muted">
                    {new Date(entry.updatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Items & Delivery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <h2 className="font-display text-xl font-bold text-brand-black">
            Order Items
          </h2>
          <div className="space-y-3">
            {tracking.items.map((item, idx) => (
              <div
                key={item._id || idx}
                className="flex items-start justify-between gap-3 pb-3 border-b border-brand-black/5 text-sm"
              >
                <div>
                  <p className="font-semibold text-brand-black">
                    {item.quantity} × {item.nameSnapshot}
                  </p>
                  {item.isCustom && item.customization && (
                    <p className="text-xs text-brand-muted mt-0.5">
                      {item.customization.base?.name}, {item.customization.sauce?.name},{' '}
                      {item.customization.cheese?.name}
                      {item.customization.vegetables?.length
                        ? ` + ${item.customization.vegetables.map((v) => v.name).join(', ')}`
                        : ''}
                    </p>
                  )}
                </div>
                <span className="font-bold text-brand-black">₹{item.lineTotal}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-1.5 text-sm">
            <div className="flex justify-between text-brand-muted">
              <span>Subtotal</span>
              <span>₹{tracking.subtotal}</span>
            </div>
            {tracking.discount > 0 && (
              <div className="flex justify-between text-brand-success">
                <span>Discount</span>
                <span>-₹{tracking.discount}</span>
              </div>
            )}
            <div className="flex justify-between text-brand-muted">
              <span>Delivery</span>
              <span>{tracking.deliveryFee === 0 ? 'FREE' : `₹${tracking.deliveryFee}`}</span>
            </div>
            <div className="flex justify-between text-brand-muted">
              <span>Tax (GST)</span>
              <span>₹{tracking.tax}</span>
            </div>
            <div className="flex justify-between font-display text-lg font-bold text-brand-black pt-2 border-t border-brand-black/10">
              <span>Total</span>
              <span className="text-brand-orange">₹{tracking.totalAmount}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-orange" />
            <h2 className="font-display text-xl font-bold text-brand-black">
              Delivery Address
            </h2>
          </div>
          <div className="text-sm text-brand-text space-y-1">
            <p className="font-semibold">{tracking.deliveryAddress.street}</p>
            {tracking.deliveryAddress.landmark && (
              <p className="text-brand-muted text-xs">
                Near {tracking.deliveryAddress.landmark}
              </p>
            )}
            <p className="text-brand-muted">
              {tracking.deliveryAddress.city}, {tracking.deliveryAddress.state} —{' '}
              {tracking.deliveryAddress.postalCode}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
