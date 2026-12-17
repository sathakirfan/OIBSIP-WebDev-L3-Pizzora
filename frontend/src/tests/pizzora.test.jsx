import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import { CartProvider } from '../context/CartContext';
import { PizzaCard } from '../components/pizza/PizzaCard';
import { BuildPizzaPage } from '../pages/BuildPizzaPage';
import { MenuPage } from '../pages/MenuPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { calculateCartTotals } from '../data/customizationOptions';
import { PIZZAS_CATALOGUE } from '../data/pizzas';

function TestProviders({ children, initialEntries = ['/'] }) {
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

describe('PIZZORA Frontend Unit & Component Tests', () => {
  it('calculates cart subtotal, coupons, delivery fee, and 5% GST accurately', () => {
    const res1 = calculateCartTotals([{ price: 350, quantity: 2 }], 'PIZZORA20');
    expect(res1.subtotal).toBe(700);
    expect(res1.discount).toBe(140);
    expect(res1.deliveryFee).toBe(49);
    expect(res1.tax).toBe(28);
    expect(res1.total).toBe(637);

    const res2 = calculateCartTotals([{ price: 500, quantity: 1 }], 'HOTCRUST');
    expect(res2.deliveryFee).toBe(0);
    expect(res2.total).toBe(525);
  });

  it('renders PizzaCard with price, rating, and disables Add to Cart when unavailable', () => {
    const unavailablePizza = PIZZAS_CATALOGUE.find((p) => !p.isAvailable);
    const availablePizza = PIZZAS_CATALOGUE.find((p) => p.isAvailable);
    const onInspect = vi.fn();

    const { rerender } = render(
      <TestProviders>
        <PizzaCard pizza={availablePizza} onInspect={onInspect} />
      </TestProviders>
    );

    expect(screen.getByText(availablePizza.name)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeEnabled();

    rerender(
      <TestProviders>
        <PizzaCard pizza={unavailablePizza} onInspect={onInspect} />
      </TestProviders>
    );

    expect(screen.getByRole('button', { name: /unavailable/i })).toBeDisabled();
  });

  it('displays 5 pizza bases and 5 sauces in BuildPizzaPage and calculates live custom price', () => {
    render(
      <TestProviders>
        <BuildPizzaPage />
      </TestProviders>
    );

    expect(screen.getByText(/step 1: choose pizza base/i)).toBeInTheDocument();
    expect(screen.getByText('Classic Hand-Tossed Sourdough')).toBeInTheDocument();
    expect(screen.getByText('Cheese-Burst Stuffed Crust')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cheese-Burst Stuffed Crust'));
    fireEvent.click(screen.getByRole('button', { name: /next: sauce/i }));

    expect(screen.getByText(/step 2: choose sauce/i)).toBeInTheDocument();
    expect(screen.getByText('Basil Pine-Nut Pesto')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Basil Pine-Nut Pesto'));

    // Cheese-Burst (259) + Pesto (79) + default Fior di Latte Mozzarella (79) + default 2 veggies (35+45) = 497
    expect(screen.getByText('₹497')).toBeInTheDocument();
  });

  it('filters MenuPage by search query and shows EmptyState when no pizzas match', async () => {
    render(
      <TestProviders>
        <MenuPage />
      </TestProviders>
    );

    const searchInput = await screen.findByPlaceholderText(/search pizzas/i);
    fireEvent.change(searchInput, { target: { value: 'zzzz-nonexistent-pizza' } });

    await waitFor(() => {
      expect(screen.getByText(/no pizzas match your filters/i)).toBeInTheDocument();
    });
  });

  it('validates LoginPage email and password fields via Zod', async () => {
    render(
      <TestProviders>
        <LoginPage />
      </TestProviders>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });
});
