import { apiClient } from './api';

export const fetchProductsApi = async (params = {}) => {
  const { data } = await apiClient.get('/products', { params });
  return data;
};

export const fetchCustomizationOptionsApi = async () => {
  const { data } = await apiClient.get('/products/customization-options');
  return data;
};

export const fetchCartApi = async () => {
  const { data } = await apiClient.get('/cart');
  return data;
};

export const addToCartApi = async (payload) => {
  const { data } = await apiClient.post('/cart', payload);
  return data;
};

export const updateCartItemApi = async (itemId, quantity) => {
  const { data } = await apiClient.put(`/cart/${itemId}`, { quantity });
  return data;
};

export const removeCartItemApi = async (itemId) => {
  const { data } = await apiClient.delete(`/cart/${itemId}`);
  return data;
};

export const createOrderApi = async (payload) => {
  const { data } = await apiClient.post('/orders', payload);
  return data;
};

export const fetchMyOrdersListApi = async () => {
  const { data } = await apiClient.get('/orders/my-orders');
  return data;
};

export const fetchOrderTrackingApi = async (orderId) => {
  const { data } = await apiClient.get(`/orders/${orderId}/track`);
  return data;
};

export const createPaymentOrderApi = async (orderId) => {
  const { data } = await apiClient.post('/payments/create-order', { orderId });
  return data;
};

export const verifyPaymentApi = async (payload) => {
  const { data } = await apiClient.post('/payments/verify', payload);
  return data;
};

export const recordPaymentFailureApi = async (payload) => {
  const { data } = await apiClient.post('/payments/fail', payload);
  return data;
};
