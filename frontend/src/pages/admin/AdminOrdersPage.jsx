import { useEffect, useState } from 'react';
import { Eye, Radio, Search } from 'lucide-react';
import {
  fetchAdminOrdersApi,
  updateAdminOrderStatusApi,
} from '../../services/adminApi';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';

const STATUS_TABS = [
  'All',
  'Order Received',
  'In Kitchen',
  'Sent to Delivery',
  'Delivered',
];

const NEXT_STATUS = {
  'Order Received': 'In Kitchen',
  'In Kitchen': 'Sent to Delivery',
  'Sent to Delivery': 'Delivered',
};

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState('');
  const { showToast } = useToast();
  const { socket, connected } = useSocket();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrdersApi({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setOrders(res?.data?.orders || []);
    } catch {
      showToast({ title: 'Error', message: 'Unable to fetch orders.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNewOrder = (payload) => {
      showToast({
        title: 'New Kitchen Order',
        message: `${payload.orderNumber} from ${payload.customerName || 'Customer'} (₹${payload.totalAmount})`,
        type: 'info',
      });
      loadOrders();
    };

    const handleOrderUpdated = () => {
      loadOrders();
    };

    socket.on('admin:newOrder', handleNewOrder);
    socket.on('admin:orderUpdated', handleOrderUpdated);

    return () => {
      socket.off('admin:newOrder', handleNewOrder);
      socket.off('admin:orderUpdated', handleOrderUpdated);
    };
  }, [socket, statusFilter]);

  const handleAdvanceStatus = async (order, nextStatus) => {
    setUpdatingId(order._id);
    try {
      const res = await updateAdminOrderStatusApi(order._id, { status: nextStatus });
      showToast({
        title: 'Status Updated',
        message: `${order.orderNumber} is now "${nextStatus}".`,
        type: 'success',
      });
      if (selectedOrder?._id === order._id) {
        setSelectedOrder(res.data.order);
      }
      await loadOrders();
    } catch (err) {
      showToast({
        title: 'Transition Blocked',
        message: err.response?.data?.message || 'Unable to update order status.',
        type: 'error',
      });
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-black">
            Order Management Panel
          </h1>
          <p className="text-sm text-brand-muted">
            Advance kitchen workflow stages and inspect customer order details &amp; custom toppings.
          </p>
        </div>
        <Badge tone={connected ? 'success' : 'neutral'}>
          <Radio className={`w-3.5 h-3.5 ${connected ? 'animate-pulse' : ''}`} />
          {connected ? 'Live Kitchen Feed Connected' : 'Connecting Feed...'}
        </Badge>
      </div>

      {/* Filters */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-5 shadow-card space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          className="flex gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order #, customer name, email, or phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-black/15 bg-brand-cream/40 text-sm"
            />
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                statusFilter === tab
                  ? 'bg-brand-black text-white border-brand-black'
                  : 'bg-brand-cream/60 text-brand-text border-brand-black/10 hover:border-brand-orange'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-brand-muted">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-brand-muted">No matching orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-cream/70 border-b border-brand-black/10 text-xs uppercase text-brand-muted">
                <tr>
                  <th className="py-3.5 px-5">Order #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-black/5">
                {orders.map((order) => {
                  const nextStatus = NEXT_STATUS[order.orderStatus];
                  return (
                    <tr key={order._id} className="hover:bg-brand-cream/30">
                      <td className="py-3.5 px-5">
                        <span className="font-mono text-xs font-bold text-brand-black block">
                          {order.orderNumber}
                        </span>
                        <span className="text-[11px] text-brand-muted">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-brand-black">{order.customerSnapshot?.name}</p>
                        <p className="text-xs text-brand-muted">{order.customerSnapshot?.phone}</p>
                      </td>
                      <td className="py-3.5 px-4 font-bold">₹{order.totalAmount}</td>
                      <td className="py-3.5 px-4">
                        <Badge tone={order.paymentStatus === 'Successful' ? 'success' : 'neutral'}>
                          {order.paymentMethod?.toUpperCase()} • {order.paymentStatus}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={order.orderStatus === 'Delivered' ? 'success' : 'orange'}>
                          {order.orderStatus}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {nextStatus && (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={updatingId === order._id}
                              onClick={() => handleAdvanceStatus(order, nextStatus)}
                            >
                              Move → {nextStatus}
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            aria-label={`Inspect ${order.orderNumber}`}
                            className="p-2 rounded-xl border border-brand-black/15 hover:border-brand-orange"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-brand-cream/60 rounded-2xl p-4 border border-brand-black/10">
              <div>
                <p className="text-xs font-bold uppercase text-brand-muted mb-1">Customer</p>
                <p className="font-semibold">{selectedOrder.customerSnapshot?.name}</p>
                <p className="text-xs text-brand-muted">{selectedOrder.customerSnapshot?.email}</p>
                <p className="text-xs text-brand-muted">+91 {selectedOrder.customerSnapshot?.phone}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-brand-muted mb-1">Delivery Address</p>
                <p>{selectedOrder.deliveryAddress?.street}</p>
                <p className="text-xs text-brand-muted">
                  {selectedOrder.deliveryAddress?.city}, {selectedOrder.deliveryAddress?.state} —{' '}
                  {selectedOrder.deliveryAddress?.postalCode}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase text-brand-muted mb-2">Items &amp; Customizations</p>
              <div className="space-y-2.5">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="rounded-xl border border-brand-black/10 p-3 flex justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold">
                        {item.quantity} × {item.nameSnapshot}
                      </p>
                      {item.isCustom && item.customization && (
                        <p className="text-xs text-brand-muted mt-0.5">
                          Base: {item.customization.base?.name} | Sauce: {item.customization.sauce?.name} | Cheese:{' '}
                          {item.customization.cheese?.name}
                          {item.customization.vegetables?.length
                            ? ` | Veggies: ${item.customization.vegetables.map((v) => v.name).join(', ')}`
                            : ''}
                        </p>
                      )}
                    </div>
                    <span className="font-bold">₹{item.lineTotal}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-brand-black/10">
              <div className="text-xs text-brand-muted">
                Payment: <strong>{selectedOrder.paymentStatus}</strong> ({selectedOrder.paymentMethod}) • Total:{' '}
                <strong className="text-brand-black">₹{selectedOrder.totalAmount}</strong>
              </div>
              {NEXT_STATUS[selectedOrder.orderStatus] && (
                <Button
                  size="sm"
                  variant="primary"
                  loading={updatingId === selectedOrder._id}
                  onClick={() =>
                    handleAdvanceStatus(selectedOrder, NEXT_STATUS[selectedOrder.orderStatus])
                  }
                >
                  Advance to {NEXT_STATUS[selectedOrder.orderStatus]}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
