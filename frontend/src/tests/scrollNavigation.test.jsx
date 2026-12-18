import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollToTop } from '../components/common/ScrollToTop';
import { BackToTop } from '../components/common/BackToTop';
import { Navbar } from '../components/layout/Navbar';
import { AdminLayout } from '../components/admin/AdminLayout';
import { HomePage } from '../pages/HomePage';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { SocketProvider } from '../context/SocketContext';
import { CartProvider } from '../context/CartContext';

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

function RouteNavigatorHarness() {
  const navigate = useNavigate();

  return (
    <div>
      <button type="button" onClick={() => navigate('/menu')}>
        Go Menu
      </button>
      <button type="button" onClick={() => navigate('/cart')}>
        Go Cart
      </button>
      <button type="button" onClick={() => navigate('/checkout')}>
        Go Checkout
      </button>
      <button type="button" onClick={() => navigate('/profile')}>
        Go Profile
      </button>
      <button type="button" onClick={() => navigate('/dashboard')}>
        Go Dashboard
      </button>
      <button type="button" onClick={() => navigate('/orders/ord_101/track')}>
        Go Track
      </button>
      <button type="button" onClick={() => navigate('/login')}>
        Go Login
      </button>
      <button type="button" onClick={() => navigate('/register')}>
        Go Register
      </button>
      <button type="button" onClick={() => navigate('/forgot-password')}>
        Go Forgot Password
      </button>
      <button type="button" onClick={() => navigate('/admin/login')}>
        Go Admin Login
      </button>
      <button type="button" onClick={() => navigate('/admin')}>
        Go Admin
      </button>
      <button type="button" onClick={() => navigate('/admin/inventory')}>
        Go Admin Inventory
      </button>
      <button type="button" onClick={() => navigate('/admin/products')}>
        Go Admin Products
      </button>
      <button type="button" onClick={() => navigate('/admin/orders')}>
        Go Admin Orders
      </button>
      <button type="button" onClick={() => navigate(-1)}>
        Browser Back
      </button>
      <button type="button" onClick={() => navigate(1)}>
        Browser Forward
      </button>
      <button type="button" onClick={() => navigate('/#home-menu')}>
        Go Hash Menu
      </button>
      <section id="home-menu">Home Menu Anchor</section>
      <section id="home-about">Home About Anchor</section>
      <section id="home-contact">Home Contact Anchor</section>
    </div>
  );
}

describe('Global Scroll-to-Top & Navigation Enhancement', () => {
  let scrollToSpy;
  let scrollIntoViewSpy;
  let reducedMotionMatches = false;

  beforeEach(() => {
    reducedMotionMatches = false;
    scrollToSpy = vi.fn();
    scrollIntoViewSpy = vi.fn();

    Object.defineProperty(window, 'scrollTo', {
      writable: true,
      configurable: true,
      value: scrollToSpy,
    });

    Object.defineProperty(window, 'scrollY', {
      writable: true,
      configurable: true,
      value: 0,
    });

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: query.includes('prefers-reduced-motion') ? reducedMotionMatches : false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    Element.prototype.scrollIntoView = scrollIntoViewSpy;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resets scroll to top across customer, auth, order, and admin route transitions and browser history', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <RouteNavigatorHarness />
      </MemoryRouter>
    );

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });

    const buttons = [
      'Go Menu',
      'Go Cart',
      'Go Checkout',
      'Go Profile',
      'Go Dashboard',
      'Go Track',
      'Go Login',
      'Go Register',
      'Go Forgot Password',
      'Go Admin Login',
      'Go Admin',
      'Go Admin Inventory',
      'Go Admin Products',
      'Go Admin Orders',
      'Browser Back',
      'Browser Forward',
    ];

    buttons.forEach((label) => {
      scrollToSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    });
  });

  it('scrolls to target section when navigating with a hash fragment', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <RouteNavigatorHarness />
      </MemoryRouter>
    );

    scrollIntoViewSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Go Hash Menu' }));
    expect(scrollIntoViewSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('shows BackToTop button after 400px scroll, scrolls smoothly to top on click, and respects reduced motion', async () => {
    render(<BackToTop />);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /back to top/i })).not.toBeInTheDocument();
    });

    act(() => {
      window.scrollY = 450;
      window.dispatchEvent(new Event('scroll'));
    });

    const btn = screen.getByRole('button', { name: /back to top/i });
    expect(btn).toBeInTheDocument();

    fireEvent.click(btn);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });

    reducedMotionMatches = true;
    scrollToSpy.mockClear();
    fireEvent.click(btn);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });

    act(() => {
      window.scrollY = 120;
      window.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /back to top/i })).not.toBeInTheDocument();
    });
  });

  it('handles Navbar active route smooth scroll-to-top and mobile menu closing', () => {
    render(
      <TestProviders initialEntries={['/menu']}>
        <ScrollToTop />
        <Navbar />
        <Routes>
          <Route path="/" element={<div>Home View</div>} />
          <Route path="/menu" element={<div>Menu View</div>} />
          <Route path="/cart" element={<div>Cart View</div>} />
        </Routes>
      </TestProviders>
    );

    scrollToSpy.mockClear();
    const menuLinks = screen.getAllByRole('link', { name: 'Menu' });
    fireEvent.click(menuLinks[0]);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });

    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(toggleBtn);

    const mobileMenuLinks = screen.getAllByRole('link', { name: 'Home' });
    scrollToSpy.mockClear();
    fireEvent.click(mobileMenuLinks[mobileMenuLinks.length - 1]);
    expect(screen.getByText('Home View')).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });

  it('handles AdminLayout sidebar and quick-navigation scroll behavior cleanly', () => {
    render(
      <TestProviders initialEntries={['/admin/inventory']}>
        <ScrollToTop />
        <AdminLayout>
          <Routes>
            <Route path="/admin" element={<div>Admin Overview Page</div>} />
            <Route path="/admin/products" element={<div>Admin Products Page</div>} />
            <Route path="/admin/inventory" element={<div>Admin Inventory Page</div>} />
            <Route path="/admin/orders" element={<div>Admin Orders Page</div>} />
          </Routes>
        </AdminLayout>
      </TestProviders>
    );

    expect(screen.getByText('Admin Inventory Page')).toBeInTheDocument();

    scrollToSpy.mockClear();
    const inventoryLinks = screen.getAllByRole('link', { name: 'Inventory' });
    fireEvent.click(inventoryLinks[0]);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });

    scrollToSpy.mockClear();
    const orderLinks = screen.getAllByRole('link', { name: 'Orders' });
    fireEvent.click(orderLinks[orderLinks.length - 1]);
    expect(screen.getByText('Admin Orders Page')).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });

  it('renders homepage section anchors and smooth-scrolls via Hero Jump-to controls', () => {
    const { container } = render(
      <TestProviders initialEntries={['/']}>
        <HomePage />
      </TestProviders>
    );

    expect(container.querySelector('#home-top')).toBeInTheDocument();
    expect(container.querySelector('#home-menu')).toBeInTheDocument();
    expect(container.querySelector('#home-about')).toBeInTheDocument();
    expect(container.querySelector('#home-contact')).toBeInTheDocument();

    scrollToSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'smooth' });

    ['Menu', 'About', 'Contact'].forEach((sectionLabel) => {
      scrollIntoViewSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: sectionLabel }));
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });
  });
});
