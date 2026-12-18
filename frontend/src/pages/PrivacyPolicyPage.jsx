import {
  Cookie,
  Database,
  Globe,
  Lock,
  MailCheck,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { LegalDocumentLayout } from '../components/common/LegalDocumentLayout';

const PRIVACY_SECTIONS = [
  {
    id: 'privacy-collection',
    title: 'Information We Collect',
    icon: Database,
    paragraphs: [
      'When you browse PIZZORA, customize a pizza, create an account, or place an order, we collect only the information needed to prepare your food accurately, verify payments, and keep you updated in real time.',
    ],
    bullets: [
      {
        label: 'Account & Profile Details',
        text: 'Your full name, email address, 10-digit mobile number, and saved delivery addresses (street, landmark, city, state, and 6-digit PIN code).',
      },
      {
        label: 'Google Sign-In (OAuth 2.0) Information',
        text: 'If you choose "Continue with Google", we receive your verified Google email address, display name, Google account identifier, and profile picture strictly to authenticate your customer account.',
      },
      {
        label: 'Order & Customization Records',
        text: 'Selected pizzas, custom ingredients (bases, sauces, cheeses, vegetables), promotional codes applied, price snapshots, and delivery notes.',
      },
      {
        label: 'Payment Verification Metadata',
        text: 'Razorpay order IDs, payment IDs, cryptographic signature verification status, and payment timestamps. PIZZORA never stores raw card numbers, CVVs, or UPI PINs on its servers.',
      },
    ],
  },
  {
    id: 'privacy-usage',
    title: 'How We Use Your Data',
    icon: MailCheck,
    paragraphs: [
      'Your personal data is used strictly to deliver a fast, secure, and transparent kitchen-to-doorstep experience:',
    ],
    bullets: [
      {
        label: 'Order Preparation & Delivery',
        text: 'Calculating authoritative order totals, deducting fresh kitchen inventory accurately, and dispatching deliveries to your chosen address.',
      },
      {
        label: 'Live Order Tracking',
        text: 'Broadcasting real-time status transitions (Order Received, In Kitchen, Sent to Delivery, Delivered) exclusively to your authenticated Socket.IO order room.',
      },
      {
        label: 'Transactional Communications',
        text: 'Sending email verification links, password reset tokens, and order updates when SMTP notifications are triggered.',
      },
      {
        label: 'Fraud Prevention & Security',
        text: 'Verifying Razorpay payment signatures, enforcing rate limits, and protecting customer and kitchen admin portals from unauthorized access.',
      },
    ],
  },
  {
    id: 'privacy-cookies',
    title: 'Cookies & Browser Storage',
    icon: Cookie,
    paragraphs: [
      'PIZZORA uses essential cookies and browser storage strictly for authentication continuity and shopping cart persistence—never for invasive third-party advertising trackers.',
    ],
    bullets: [
      {
        label: 'Authentication Tokens',
        text: 'Secure HTTP-only JWT cookies and session storage tokens keep your customer or admin session authenticated across page reloads.',
      },
      {
        label: 'Guest Cart Persistence',
        text: 'If you build a cart before signing in, items and promo codes are temporarily stored in your browser localStorage and synced when you check out.',
      },
    ],
  },
  {
    id: 'privacy-third-parties',
    title: 'Trusted Third-Party Services',
    icon: Globe,
    paragraphs: [
      'We partner with industry-standard infrastructure providers solely to run core platform functionality. We never sell or rent customer lists to marketers.',
    ],
    bullets: [
      {
        label: 'Google Identity Services',
        text: 'Processes optional Google OAuth 2.0 authentication on Login and Registration pages.',
      },
      {
        label: 'Razorpay Payment Gateway',
        text: 'Handles card, UPI, netbanking, and wallet checkout flows securely inside Razorpay’s hosted modal.',
      },
      {
        label: 'MongoDB Atlas & Cloud Hosting',
        text: 'Hosts encrypted application databases (MongoDB Atlas), API services (Render), and web assets (Vercel).',
      },
    ],
  },
  {
    id: 'privacy-security',
    title: 'Data Protection & Access Controls',
    icon: Lock,
    paragraphs: [
      'Security is built into every layer of the PIZZORA stack. Passwords created locally are salted and hashed with bcrypt (12 salt rounds), HTTP headers are hardened via Helmet, API inputs are validated via Zod schemas, and admin endpoints are strictly gated by role-based JWT verification.',
      'Google Sign-In is restricted exclusively to customer accounts and can never escalate privileges to the PIZZORA Kitchen Admin portal.',
    ],
  },
  {
    id: 'privacy-rights',
    title: 'Your Choices & Contact',
    icon: UserCheck,
    paragraphs: [
      'You can view or edit your name, 10-digit mobile number, saved delivery addresses, and order history anytime from your Profile and Customer Dashboard. You may also revoke PIZZORA’s Google Sign-In connection from your Google Account permissions settings.',
      'For privacy questions, data correction requests, or account deletion inquiries, contact our Data Support Desk at hello@pizzora.in or +91 98765 43210.',
    ],
  },
];

export function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      eyebrow="Legal & Data Protection"
      title="Privacy Policy"
      subtitle="Transparency starts in the kitchen and extends to how we safeguard your personal data, delivery addresses, Google Sign-In details, and Razorpay checkout records."
      lastUpdated="December 18, 2026"
      icon={ShieldCheck}
      sections={PRIVACY_SECTIONS}
      alternateLink={{ label: 'Terms & Conditions', to: '/terms-and-conditions' }}
    />
  );
}
