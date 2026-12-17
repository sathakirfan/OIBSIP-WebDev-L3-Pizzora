import { useEffect, useState } from 'react';
import { AlertTriangle, BellRing, History, Minus, Plus, Sliders } from 'lucide-react';
import {
  createIngredientApi,
  fetchInventoryApi,
  fetchInventoryHistoryApi,
  fetchInventoryNotificationsApi,
  triggerLowStockAlertsApi,
  updateInventoryItemApi,
} from '../../services/adminApi';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';

const CATEGORY_TABS = [
  { id: 'all', label: 'All Stock' },
  { id: 'base', label: 'Pizza Bases' },
  { id: 'sauce', label: 'Sauces' },
  { id: 'cheese', label: 'Cheeses' },
  { id: 'vegetable', label: 'Vegetables' },
];

export function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [checkingAlerts, setCheckingAlerts] = useState(false);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustMode, setAdjustMode] = useState('add');
  const [adjustQty, setAdjustQty] = useState(20);
  const [adjustThreshold, setAdjustThreshold] = useState(20);
  const [adjustReason, setAdjustReason] = useState('Manual restock');
  const [saving, setSaving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [newIng, setNewIng] = useState({
    name: '',
    category: 'vegetable',
    price: 40,
    stock: 100,
    lowStockThreshold: 20,
    unit: 'portions',
  });

  const { showToast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [invRes, histRes, notifRes] = await Promise.all([
        fetchInventoryApi({ category }),
        fetchInventoryHistoryApi(30),
        fetchInventoryNotificationsApi(15),
      ]);
      setItems(invRes?.data?.items || []);
      setHistory(histRes?.data?.history || []);
      setNotifications(notifRes?.data?.notifications || []);
    } catch {
      showToast({ title: 'Error', message: 'Failed to load inventory.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [category]);

  const handleQuickAdjust = async (item, mode, qty) => {
    try {
      await updateInventoryItemApi(item._id, {
        mode,
        quantity: qty,
        reason: mode === 'add' ? `Quick +${qty} restock` : `Quick -${qty} reduction`,
      });
      showToast({
        title: 'Stock Updated',
        message: `${item.name} stock updated.`,
        type: 'success',
      });
      await loadData();
    } catch (err) {
      showToast({
        title: 'Update Blocked',
        message: err.response?.data?.message || 'Unable to adjust stock.',
        type: 'error',
      });
    }
  };

  const openAdjustModal = (item) => {
    setAdjustTarget(item);
    setAdjustMode('add');
    setAdjustQty(20);
    setAdjustThreshold(item.lowStockThreshold);
    setAdjustReason('Kitchen inventory adjustment');
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await updateInventoryItemApi(adjustTarget._id, {
        mode: adjustMode,
        quantity: Number(adjustQty),
        lowStockThreshold: Number(adjustThreshold),
        reason: adjustReason,
      });
      showToast({
        title: 'Inventory Saved',
        message: `${adjustTarget.name} updated.`,
        type: 'success',
      });
      setAdjustTarget(null);
      await loadData();
    } catch (err) {
      showToast({
        title: 'Adjustment Error',
        message: err.response?.data?.message || 'Invalid stock operation.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateIngredient = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createIngredientApi({
        ...newIng,
        price: Number(newIng.price),
        stock: Number(newIng.stock),
        lowStockThreshold: Number(newIng.lowStockThreshold),
      });
      showToast({
        title: 'Ingredient Added',
        message: `${newIng.name} created.`,
        type: 'success',
      });
      setAddOpen(false);
      setNewIng({
        name: '',
        category: 'vegetable',
        price: 40,
        stock: 100,
        lowStockThreshold: 20,
        unit: 'portions',
      });
      await loadData();
    } catch (err) {
      showToast({
        title: 'Error',
        message: err.response?.data?.message || 'Unable to add ingredient.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRunAlertCheck = async () => {
    setCheckingAlerts(true);
    try {
      const res = await triggerLowStockAlertsApi(true);
      showToast({
        title: 'Low-Stock Scan Complete',
        message: res.message,
        type: 'success',
      });
      await loadData();
    } catch (err) {
      showToast({
        title: 'Alert Check Failed',
        message: err.response?.data?.message || 'Unable to run stock alert scan.',
        type: 'error',
      });
    } finally {
      setCheckingAlerts(false);
    }
  };

  const lowCount = items.filter((i) => i.isLowStock).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-black">
            Kitchen Inventory Management
          </h1>
          <p className="text-sm text-brand-muted">
            Manage stock for pizza bases, sauces, cheeses, and vegetables with automated threshold alerts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" loading={checkingAlerts} onClick={handleRunAlertCheck}>
            <BellRing className="w-4 h-4" />
            Run Stock Alert Scan
          </Button>
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Ingredient
          </Button>
        </div>
      </div>

      {lowCount > 0 && (
        <div className="rounded-2xl border border-brand-error/30 bg-brand-error/5 p-4 flex items-center gap-3 text-sm text-brand-error">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            <strong>{lowCount} ingredient(s)</strong> are at or below their configured low-stock threshold.
          </span>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              category === tab.id
                ? 'bg-brand-black text-white border-brand-black'
                : 'bg-brand-surface text-brand-text border-brand-black/10 hover:border-brand-orange'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stock Table */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-brand-muted">Loading inventory...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-cream/70 border-b border-brand-black/10 text-xs uppercase text-brand-muted">
                <tr>
                  <th className="py-3.5 px-5">Ingredient</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Current Stock</th>
                  <th className="py-3.5 px-4">Threshold</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-black/5">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-brand-cream/30">
                    <td className="py-3.5 px-5 font-semibold text-brand-black">
                      {item.name}
                      <span className="block text-xs font-normal text-brand-muted">
                        Unit price: ₹{item.price}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 capitalize">
                      <Badge tone="neutral">{item.category}</Badge>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-black">
                      {item.stock} <span className="text-xs font-normal text-brand-muted">{item.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 text-brand-muted">
                      {item.lowStockThreshold} {item.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.isLowStock ? (
                        <Badge tone="error">Low Stock</Badge>
                      ) : (
                        <Badge tone="success">Healthy</Badge>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickAdjust(item, 'reduce', 5)}
                          className="px-2.5 py-1.5 rounded-lg border border-brand-black/15 text-xs font-semibold hover:border-brand-error text-brand-text"
                        >
                          <Minus className="w-3 h-3 inline mr-0.5" />5
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickAdjust(item, 'add', 10)}
                          className="px-2.5 py-1.5 rounded-lg border border-brand-black/15 text-xs font-semibold hover:border-brand-success text-brand-text"
                        >
                          <Plus className="w-3 h-3 inline mr-0.5" />10
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjustModal(item)}
                          aria-label={`Configure ${item.name}`}
                          className="p-2 rounded-lg bg-brand-black text-white hover:bg-brand-orange transition-colors"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inventory History Log */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-brand-orange" />
          <h2 className="font-display text-xl font-bold text-brand-black">
            Inventory Transaction History
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-brand-black/10 text-xs uppercase text-brand-muted">
              <tr>
                <th className="py-2.5 pr-4">Time</th>
                <th className="py-2.5 pr-4">Ingredient</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Delta</th>
                <th className="py-2.5 pr-4">Stock</th>
                <th className="py-2.5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-black/5">
              {history.map((tx) => (
                <tr key={tx._id}>
                  <td className="py-2.5 pr-4 text-brand-muted whitespace-nowrap">
                    {new Date(tx.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 font-semibold text-brand-black">
                    {tx.ingredient?.name || 'Deleted'}
                  </td>
                  <td className="py-2.5 pr-4 capitalize">{tx.type.replace('_', ' ')}</td>
                  <td
                    className={`py-2.5 pr-4 font-bold ${
                      tx.quantityChange >= 0 ? 'text-brand-success' : 'text-brand-error'
                    }`}
                  >
                    {tx.quantityChange >= 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                  </td>
                  <td className="py-2.5 pr-4">
                    {tx.previousStock} → <strong>{tx.newStock}</strong>
                  </td>
                  <td className="py-2.5 text-brand-muted">{tx.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low-Stock Notification History */}
      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <BellRing className="w-5 h-5 text-brand-orange" />
          <h2 className="font-display text-xl font-bold text-brand-black">
            Automated Low-Stock Email Alerts
          </h2>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-brand-muted">
            No low-stock email alerts triggered yet. Scheduled checks run automatically every 15 minutes.
          </p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n._id}
                className="rounded-2xl border border-brand-black/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div>
                  <p className="font-semibold text-brand-black">{n.message}</p>
                  <p className="text-xs text-brand-muted">
                    To: {n.recipientEmail} • {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge tone={n.status === 'sent' ? 'success' : n.status === 'failed' ? 'error' : 'neutral'}>
                  {n.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Adjust Modal */}
      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust ${adjustTarget?.name || 'Ingredient'}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Adjustment Type</label>
            <select
              value={adjustMode}
              onChange={(e) => setAdjustMode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm bg-white"
            >
              <option value="add">Add Stock (+)</option>
              <option value="reduce">Reduce Stock (-)</option>
              <option value="set">Set Exact Stock</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity</label>
              <input
                type="number"
                min={0}
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Low-Stock Threshold</label>
              <input
                type="number"
                min={0}
                value={adjustThreshold}
                onChange={(e) => setAdjustThreshold(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reason</label>
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Stock</Button>
          </div>
        </form>
      </Modal>

      {/* Create Ingredient Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Kitchen Ingredient"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateIngredient} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Ingredient Name *</label>
            <input
              type="text"
              required
              value={newIng.name}
              onChange={(e) => setNewIng((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={newIng.category}
                onChange={(e) => setNewIng((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm bg-white"
              >
                <option value="base">Pizza Base</option>
                <option value="sauce">Sauce</option>
                <option value="cheese">Cheese</option>
                <option value="vegetable">Vegetable</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Addon Price (₹)</label>
              <input
                type="number"
                min={0}
                value={newIng.price}
                onChange={(e) => setNewIng((p) => ({ ...p, price: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Initial Stock</label>
              <input
                type="number"
                min={0}
                value={newIng.stock}
                onChange={(e) => setNewIng((p) => ({ ...p, stock: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Low Threshold</label>
              <input
                type="number"
                min={0}
                value={newIng.lowStockThreshold}
                onChange={(e) => setNewIng((p) => ({ ...p, lowStockThreshold: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Create Ingredient</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
