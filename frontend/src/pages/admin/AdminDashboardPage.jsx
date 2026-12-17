import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  Pizza,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchAdminDashboardApi } from '../../services/adminApi';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminDashboardApi()
      .then((res) => {
        if (!active) return;
        setDashboard(res.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load dashboard metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-brand-muted">
        Loading live kitchen analytics...
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-3xl bg-brand-surface border border-brand-error/30 p-8 text-center text-sm text-brand-error">
        {error || 'Dashboard unavailable'}
      </div>
    );
  }

  const { metrics, lowStockItems, recentOrders, ordersByStatus, salesByDay } = dashboard;

  const statCards = [
    { label: 'Total Revenue', value: `₹${metrics.totalRevenue}`, icon: IndianRupee, tone: 'orange' },
    { label: 'Total Orders', value: metrics.totalOrders, icon: ShoppingBag },
    { label: 'Pending Orders', value: metrics.pendingOrders, icon: Clock },
    { label: 'Completed Orders', value: metrics.completedOrders, icon: CheckCircle2 },
    { label: 'Total Customers', value: metrics.totalCustomers, icon: Users },
    { label: 'Available Pizzas', value: metrics.availableProducts, icon: Pizza },
    {
      label: 'Low-Stock Alerts',
      value: metrics.lowStockCount,
      icon: AlertTriangle,
      alert: metrics.lowStockCount > 0,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-black">
            Admin Overview Dashboard
          </h1>
          <p className="text-sm text-brand-muted">
            Live operational metrics from MongoDB orders, customers, catalogue, and ingredient stock.
          </p>
        </div>

        <div className="flex gap-2.5">
          <Link to="/admin/orders">
            <Button variant="primary" size="sm">Manage Orders</Button>
          </Link>
          <Link to="/admin/inventory">
            <Button variant="outline" size="sm">Check Inventory</Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 shadow-card bg-brand-surface ${
                card.alert ? 'border-brand-error/40 bg-red-50/40' : 'border-brand-black/10'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                  {card.label}
                </span>
                <Icon
                  className={`w-4 h-4 ${
                    card.alert ? 'text-brand-error' : 'text-brand-orange'
                  }`}
                />
              </div>
              <p className="font-display text-2xl font-bold text-brand-black">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-brand-black mb-4">
            7-Day Revenue Trend (₹)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesByDay}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6B2C" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FF6B2C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#FF6B2C"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-brand-black mb-4">
            Orders by Lifecycle Stage
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD3" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#171717" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-brand-black">
              Low-Stock Ingredients ({lowStockItems.length})
            </h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-brand-orange hover:underline">
              Restock →
            </Link>
          </div>

          {lowStockItems.length === 0 ? (
            <p className="text-sm text-brand-muted py-4">
              All pizza bases, sauces, cheeses, and vegetables are above threshold.
            </p>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.map((ing) => (
                <div
                  key={ing._id}
                  className="rounded-2xl border border-brand-error/25 bg-brand-error/5 p-3.5 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-semibold text-brand-black">{ing.name}</p>
                    <p className="text-xs text-brand-muted capitalize">
                      {ing.category} • Threshold {ing.lowStockThreshold}
                    </p>
                  </div>
                  <Badge tone="error">
                    {ing.stock} {ing.unit}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-brand-black">
              Recent Orders
            </h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-brand-orange hover:underline">
              View All →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-6 text-center text-sm text-brand-muted">
              <Package className="w-8 h-8 mx-auto mb-2 text-brand-orange/60" />
              No orders recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-black/10 text-xs text-brand-muted uppercase">
                    <th className="py-2.5 pr-3">Order #</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Total</th>
                    <th className="py-2.5 pr-3">Payment</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-black/5">
                  {recentOrders.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-3 pr-3 font-mono text-xs font-bold">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3 pr-3">{ord.customerSnapshot?.name}</td>
                      <td className="py-3 pr-3 font-semibold">₹{ord.totalAmount}</td>
                      <td className="py-3 pr-3">
                        <Badge tone={ord.paymentStatus === 'Successful' ? 'success' : 'neutral'}>
                          {ord.paymentStatus}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Badge tone="orange">{ord.orderStatus}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
