import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { TermsConditionsPage } from '../pages/TermsConditionsPage';
import { Footer } from '../components/layout/Footer';

describe('PIZZORA Privacy Policy & Terms and Conditions Pages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders PrivacyPolicyPage with sections, quick navigation scroll, and Terms link', () => {
    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    render(
      <MemoryRouter initialEntries={['/privacy-policy']}>
        <PrivacyPolicyPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /^privacy policy$/i })).toBeInTheDocument();
    expect(screen.getByText(/google sign-in \(oauth 2\.0\) information/i)).toBeInTheDocument();
    expect(screen.getByText(/razorpay payment gateway/i)).toBeInTheDocument();

    const quickNavBtn = screen.getByRole('button', { name: /information we collect/i });
    fireEvent.click(quickNavBtn);
    expect(scrollIntoViewSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

    const termsLink = screen.getByRole('link', { name: /read terms & conditions/i });
    expect(termsLink).toHaveAttribute('href', '/terms-and-conditions');
  });

  it('renders TermsConditionsPage with PIZZORA service clauses, quick navigation, and Privacy link', () => {
    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    render(
      <MemoryRouter initialEntries={['/terms-and-conditions']}>
        <TermsConditionsPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /^terms & conditions$/i })).toBeInTheDocument();
    expect(screen.getByText(/signature verification/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /food allergens & dietary notice/i })
    ).toBeInTheDocument();

    const quickNavBtn = screen.getByRole('button', { name: /payments, razorpay & refunds/i });
    fireEvent.click(quickNavBtn);
    expect(scrollIntoViewSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

    const privacyLink = screen.getByRole('link', { name: /read privacy policy/i });
    expect(privacyLink).toHaveAttribute('href', '/privacy-policy');
  });

  it('exposes Privacy Policy and Terms & Conditions links in Footer', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/privacy-policy'
    );
    expect(screen.getByRole('link', { name: /terms & conditions/i })).toHaveAttribute(
      'href',
      '/terms-and-conditions'
    );
  });
});
