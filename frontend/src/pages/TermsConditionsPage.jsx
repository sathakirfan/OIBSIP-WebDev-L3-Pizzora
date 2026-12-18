import {
  AlertTriangle,
  CreditCard,
  Flame,
  Scale,
  ScrollText,
  ShieldAlert,
  Truck,
  UserCheck,
} from 'lucide-react';
import { LegalDocumentLayout } from '../components/common/LegalDocumentLayout';

const TERMS_SECTIONS = [
  {
    id: 'terms-acceptance',
    title: 'Acceptance of Terms',
    icon: ScrollText,
    paragraphs: [
      'Welcome to PIZZORA. By accessing our web platform, browsing our pizza catalogue, customizing an order, signing in via email or Google, or placing an order for delivery, you agree to comply with these Terms & Conditions.',
      'If you do not agree with any part of these terms, please refrain from placing orders through the platform.',
    ],
  },
  {
    id: 'terms-accounts',
    title: 'Customer Accounts & Security',
    icon: UserCheck,
    paragraphs: [
      'To access saved delivery addresses, customer dashboards, and live order tracking, you must register a customer account or sign in using Google.',
    ],
    bullets: [
      {
        label: 'Accurate Information',
        text: 'You agree to provide truthful contact details, including a valid email address and a reachable 10-digit Indian mobile number prior to checkout.',
      },
      {
        label: 'Account Responsibility',
        text: 'You are responsible for keeping your password and session secure and for all activity conducted under your account.',
      },
      {
        label: 'Portal Separation',
        text: 'The PIZZORA Admin Management Dashboard is strictly reserved for authorized kitchen administrators. Unauthorized attempts to access admin APIs or other customers’ order rooms are prohibited.',
      },
    ],
  },
  {
    id: 'terms-pricing',
    title: 'Menu, Customization & Authoritative Pricing',
    icon: Flame,
    paragraphs: [
      'PIZZORA offers chef-crafted pizzas and a 4-step interactive customization builder (Pizza Base, Sauce, Cheese, and Vegetables). Product photography is illustrative; artisan stone-deck baking may create natural crust variations.',
    ],
    bullets: [
      {
        label: 'Server-Verified Totals',
        text: 'All item prices, customization add-ons, promotional coupon discounts (such as PIZZORA20, HOTCRUST, WELCOME100), 5% GST, and delivery charges are authoritatively calculated and verified by the PIZZORA backend before order confirmation.',
      },
      {
        label: 'Ingredient Availability',
        text: 'Menu items and custom toppings depend on real-time kitchen stock. If an ingredient falls below threshold stock, the platform prevents overselling at checkout.',
      },
    ],
  },
  {
    id: 'terms-payments',
    title: 'Payments, Razorpay & Refunds',
    icon: CreditCard,
    paragraphs: [
      'Customers may pay online using Razorpay (Cards, UPI, Netbanking, Wallets) or select Pay on Delivery where eligible. Where configured for demonstration or evaluation, Razorpay operates in Test Mode.',
    ],
    bullets: [
      {
        label: 'Signature Verification',
        text: 'Online orders are marked paid and confirmed only after backend HMAC-SHA256 verification of the Razorpay payment signature or webhook payload.',
      },
      {
        label: 'Cancellations & Refunds',
        text: 'Because sourdough pizzas are baked fresh to order, cancellations are not guaranteed once an order transitions to "In Kitchen". For verified failed payments, duplicate charges, or damaged deliveries, contact hello@pizzora.in with your order number.',
      },
    ],
  },
  {
    id: 'terms-delivery',
    title: 'Delivery & Live Order Tracking',
    icon: Truck,
    paragraphs: [
      'Estimated delivery timelines displayed on your Order Tracking dashboard are good-faith estimates based on kitchen load and Bengaluru delivery conditions. Please ensure your 10-digit mobile number and street/PIN details are accurate so our delivery rider can reach you promptly.',
    ],
  },
  {
    id: 'terms-allergens',
    title: 'Food Allergens & Dietary Notice',
    icon: AlertTriangle,
    paragraphs: [
      'Our kitchens actively work with Tipo 00 wheat flour (gluten), dairy cheeses, tomatoes, aromatic herbs, spices, and pine nuts (used in Basil Pine-Nut Pesto). While we maintain strict kitchen hygiene, trace cross-contact between allergens cannot be completely eliminated.',
    ],
  },
  {
    id: 'terms-conduct',
    title: 'Acceptable Use & Platform Integrity',
    icon: ShieldAlert,
    paragraphs: [
      'You agree not to misuse PIZZORA APIs, attempt to manipulate client-side price payloads, forge Razorpay callbacks, bypass rate limits, or interfere with real-time Socket.IO services. Violations may result in immediate account suspension.',
    ],
  },
  {
    id: 'terms-governing-law',
    title: 'Governing Law & Contact',
    icon: Scale,
    paragraphs: [
      'These Terms & Conditions are governed by the laws of India, with exclusive jurisdiction in the courts of Bengaluru, Karnataka. We may update these terms periodically; continued use after updates signifies acceptance.',
      'Questions regarding these terms may be sent to PIZZORA Kitchen Platform, 42 Artisan Oven Lane, Indiranagar, Bengaluru 560038, or emailed to hello@pizzora.in.',
    ],
  },
];

export function TermsConditionsPage() {
  return (
    <LegalDocumentLayout
      eyebrow="Service Agreement"
      title="Terms & Conditions"
      subtitle="Clear rules covering PIZZORA online pizza ordering, custom toppings, server-verified Razorpay payments, kitchen delivery, and responsible platform use."
      lastUpdated="December 18, 2026"
      icon={ScrollText}
      sections={TERMS_SECTIONS}
      alternateLink={{ label: 'Privacy Policy', to: '/privacy-policy' }}
    />
  );
}
