import { apiClient } from './api';

export const registerUserApi = async (payload) => {
  const { data } = await apiClient.post('/auth/register', payload);
  return data;
};

export const loginUserApi = async (payload) => {
  const { data } = await apiClient.post('/auth/login', payload);
  return data;
};

export const googleLoginApi = async (credential) => {
  const { data } = await apiClient.post('/auth/google', { credential });
  return data;
};

export const logoutUserApi = async () => {
  const { data } = await apiClient.post('/auth/logout');
  return data;
};

export const fetchMeApi = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data;
};

export const verifyEmailApi = async (token) => {
  const { data } = await apiClient.post('/auth/verify-email', { token });
  return data;
};

export const resendVerificationApi = async () => {
  const { data } = await apiClient.post('/auth/resend-verification');
  return data;
};

export const forgotPasswordApi = async (email) => {
  const { data } = await apiClient.post('/auth/forgot-password', { email });
  return data;
};

export const resetPasswordApi = async (payload) => {
  const { data } = await apiClient.post('/auth/reset-password', payload);
  return data;
};

export const updateProfileApi = async (payload) => {
  const { data } = await apiClient.put('/users/profile', payload);
  return data;
};

export const changePasswordApi = async (payload) => {
  const { data } = await apiClient.put('/users/change-password', payload);
  return data;
};

export const fetchMyOrdersApi = async () => {
  const { data } = await apiClient.get('/users/orders');
  return data;
};
