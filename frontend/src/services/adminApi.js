import { apiClient } from './api';

export const adminLoginApi = async (payload) => {
  const { data } = await apiClient.post('/admin/login', payload);
  return data;
};

export const fetchAdminDashboardApi = async () => {
  const { data } = await apiClient.get('/admin/dashboard');
  return data;
};

export const fetchAdminOrdersApi = async (params = {}) => {
  const { data } = await apiClient.get('/admin/orders', { params });
  return data;
};

export const updateAdminOrderStatusApi = async (orderId, payload) => {
  const { data } = await apiClient.put(`/admin/orders/${orderId}/status`, payload);
  return data;
};

export const fetchAdminCustomersApi = async () => {
  const { data } = await apiClient.get('/admin/customers');
  return data;
};

export const createProductApi = async (payload) => {
  const { data } = await apiClient.post('/products', payload);
  return data;
};

export const updateProductApi = async (productId, payload) => {
  const { data } = await apiClient.put(`/products/${productId}`, payload);
  return data;
};

export const deleteProductApi = async (productId) => {
  const { data } = await apiClient.delete(`/products/${productId}`);
  return data;
};

export const fetchInventoryApi = async (params = {}) => {
  const { data } = await apiClient.get('/inventory', { params });
  return data;
};

export const createIngredientApi = async (payload) => {
  const { data } = await apiClient.post('/inventory', payload);
  return data;
};

export const updateInventoryItemApi = async (id, payload) => {
  const { data } = await apiClient.put(`/inventory/${id}`, payload);
  return data;
};

export const fetchInventoryHistoryApi = async (limit = 50) => {
  const { data } = await apiClient.get('/inventory/history', { params: { limit } });
  return data;
};

export const triggerLowStockAlertsApi = async (force = false) => {
  const { data } = await apiClient.post('/inventory/check-alerts', { force });
  return data;
};

export const fetchInventoryNotificationsApi = async (limit = 20) => {
  const { data } = await apiClient.get('/inventory/notifications', { params: { limit } });
  return data;
};
