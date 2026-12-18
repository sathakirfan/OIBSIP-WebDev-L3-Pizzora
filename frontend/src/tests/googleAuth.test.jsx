import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import { CartProvider } from '../context/CartContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ProfilePage } from '../pages/ProfilePage';
import * as authApi from '../services/authApi';

vi.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }) => <div data-testid="google-oauth-provider">{children}</div>,
  GoogleLogin: ({ onSuccess, onError, text }) => (
    <div>
      <button
        type="button"
        onClick={() => onSuccess({ credential: 'mock-google-id-token-1234567890' })}
      >
        {text === 'signup_with' ? 'Sign up with Google' : 'Continue with Google'}
      </button>
      <button type="button" onClick={() => onError?.()}>
        Trigger Google Cancel
      </button>
    </div>
  ),
}));

function TestProviders({ children, initialEntries = ['/login'] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <CartProvider>{children}</CartProvider>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Google Sign-In Frontend Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('signs in user on LoginPage via Google credential and navigates to dashboard', async () => {
    vi.spyOn(authApi, 'fetchMeApi').mockRejectedValue(new Error('Not logged in'));
    const googleSpy = vi.spyOn(authApi, 'googleLoginApi').mockResolvedValueOnce({
      success: true,
      data: {
        token: 'jwt-google-token-abc',
        user: {
          _id: 'user_google_1',
          name: 'Google Customer',
          email: 'customer@gmail.com',
          authProvider: 'google',
          role: 'customer',
          isVerified: true,
        },
      },
    });

    render(
      <TestProviders initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Customer Dashboard Destination</div>} />
        </Routes>
      </TestProviders>
    );

    const googleButton = await screen.findByRole('button', { name: /continue with google/i });
    fireEvent.click(googleButton);

    await waitFor(() => {
      expect(googleSpy).toHaveBeenCalledWith('mock-google-id-token-1234567890');
      expect(screen.getByText('Customer Dashboard Destination')).toBeInTheDocument();
    });
  });

  it('shows server error alert when Google Sign-In is rejected by backend', async () => {
    vi.spyOn(authApi, 'fetchMeApi').mockRejectedValue(new Error('Not logged in'));
    vi.spyOn(authApi, 'googleLoginApi').mockRejectedValueOnce({
      response: {
        data: {
          message: 'Admin accounts must sign in through the Admin Portal with email and password.',
        },
      },
    });

    render(
      <TestProviders initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </TestProviders>
    );

    const googleSignupBtn = await screen.findByRole('button', { name: /sign up with google/i });
    fireEvent.click(googleSignupBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/admin portal/i);
    });
  });

  it('displays Google Sign-In password notice on ProfilePage for Google users', async () => {
    vi.spyOn(authApi, 'fetchMeApi').mockResolvedValueOnce({
      success: true,
      data: {
        user: {
          _id: 'user_google_1',
          name: 'Google Customer',
          email: 'customer@gmail.com',
          authProvider: 'google',
          role: 'customer',
          isVerified: true,
          addresses: [],
        },
      },
    });
    vi.spyOn(authApi, 'fetchMyOrdersApi').mockResolvedValueOnce({
      success: true,
      data: { orders: [] },
    });

    render(
      <TestProviders initialEntries={['/profile']}>
        <ProfilePage />
      </TestProviders>
    );

    await waitFor(() => {
      expect(screen.getByText(/connected with/i)).toBeInTheDocument();
      expect(screen.getByText(/add your 10-digit mobile number/i)).toBeInTheDocument();
    });
  });
});
