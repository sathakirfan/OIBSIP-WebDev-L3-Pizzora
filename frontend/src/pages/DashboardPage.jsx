import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { fetchMyOrdersListApi } from '../services/shopApi';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function DashboardPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchMyOrdersListApi()
      .then((res) => {
        if (!active) return;
        setOrders(res?.data?.orders || []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleOrderUpdate = (payload) => {
      setOrders((prev) =>
        prev.map((ord) =>
          ord._id === payload.orderId
            ? {
                ...ord,
                orderStatus: payload.orderStatus,
                paymentStatus: payload.paymentStatus || ord.paymentStatus,
              }
            : ord
        )
      );
      showToast({
        title: `Order ${payload.orderNumber}`,
        message: `Live status: ${payload.orderStatus}`,
        type: 'info',
      });
    };

    socket.on('order:statusUpdated', handleOrderUpdate);
    return () => {
      socket.off('order:statusUpdated', handleOrderUpdate);
    };
  }, [socket, showToast]);

  const activeOrders = orders.filter((o) => o.orderStatus !== 'Delivered');
  const recentOrders = orders.slice(0, 5);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8"
    >
      {/* Welcome Banner */}
      <div className="bg-brand-black text-brand-cream rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-soft">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-orange mb-1">
            Customer Dashboard
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-sm text-brand-cream/75 mt-1">
            {user?.email} • +91 {user?.phone}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/menu">
            <Button variant="primary">Order Pizza</Button>
          </Link>
          <Link to="/profile">
            <Button variant="outline" className="border-white/25 text-white hover:border-brand-orange">
              <User className="w-4 h-4" />
              Manage Profile
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: orders.length, icon: Package },
          { label: 'Active Orders', value: activeOrders.length, icon: Flame },
          {
            label: 'Saved Addresses',
            value: user?.addresses?.length || 0,
            icon: MapPin,
          },
          {
            label: 'Account Status',
            value: user?.isVerified ? 'Verified' : 'Unverified',
            icon: Clock,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-brand-surface rounded-2xl border border-brand-black/10 p-5 shadow-card"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                  {stat.label}
                </span>
                <Icon className="w-4 h-4 text-brand-orange" />
              </div>
              <p className="font-display text-2xl font-bold text-brand-black">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Active Orders */}
      {activeOrders.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-brand-black">
            Active Orders
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeOrders.map((order) => (
              <div
                key={order._id}
                className="bg-brand-surface rounded-3xl border border-brand-orange/30 p-6 shadow-card flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand-orange">
                      {order.orderNumber}
                    </span>
                    <h3 className="font-display text-lg font-bold text-brand-black mt-0.5">
                      {order.orderStatus}
                    </h3>
                    <p className="text-xs text-brand-muted mt-0.5">
                      {order.items.length} item(s) • Total ₹{order.totalAmount}
                    </p>
                  </div>
                  <Badge tone="orange">{order.paymentStatus}</Badge>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-brand-black/10">
                  <span className="text-xs text-brand-muted">
                    Placed {new Date(order.createdAt).toLocaleString()}
                  </span>
                  <Link to={`/orders/${order._id}/track`}>
                    <Button size="sm" variant="primary">
                      Track Live
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Order History & Saved Addresses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-brand-black/10">
            <h2 className="font-display text-xl font-bold text-brand-black">
              Recent &amp; Order History
            </h2>
            <span className="text-xs text-brand-muted">{orders.length} total</span>
          </div>

          {loading ? (
            <p className="text-sm text-brand-muted py-6">Loading orders...</p>
          ) : recentOrders.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No orders yet"
              description="Your PIZZORA order history will appear here once you place your first order."
            />
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-brand-black/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-brand-orange/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-black">
                        {order.orderNumber}
                      </span>
                      <Badge tone={order.orderStatus === 'Delivered' ? 'success' : 'orange'}>
                        {order.orderStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-brand-muted mt-1">
                      {order.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-display font-bold text-brand-black">
                      ₹{order.totalAmount}
                    </span>
                    <Link to={`/orders/${order._id}/track`}>
                      <Button size="sm" variant="outline">
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-brand-black/10">
            <h2 className="font-display text-xl font-bold text-brand-black">
              Saved Addresses
            </h2>
            <Link to="/profile" className="text-xs font-semibold text-brand-orange hover:underline">
              Edit
            </Link>
          </div>
          {user?.addresses?.length ? (
            <div className="space-y-3">
              {user.addresses.map((addr, idx) => (
                <div
                  key={addr._id || idx}
                  className="rounded-2xl bg-brand-cream/60 border border-brand-black/10 p-3.5 text-xs"
                >
                  <span className="font-bold text-brand-orange uppercase">{addr.label}</span>
                  <p className="font-semibold text-brand-black mt-1">{addr.street}</p>
                  <p className="text-brand-muted">
                    {addr.city}, {addr.state} — {addr.postalCode}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-brand-muted">
              No saved addresses yet. Add one in your profile for faster checkout.
            </p>
          )}
        </aside>
      </div>
    </motion.div>
  );
}
