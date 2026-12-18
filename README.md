# PIZZORA — Full-Stack Pizza Delivery & Inventory Management Platform

PIZZORA is a production-grade full-stack pizza ordering, customization, payment, real-time tracking, and kitchen inventory management platform built with the **MERN Stack (MongoDB, Express.js, React.js, Node.js)**, **Socket.IO**, **Razorpay (Test Mode)**, **Nodemailer**, and **node-cron**, designed in alignment with the **Oasis Infobyte Level 3 (Web Development)** specification.

## Live Deployments
- **Customer & Admin Web App (Vercel)**: https://pizzora-frontend.vercel.app
- **Privacy Policy & Terms (Vercel)**: https://pizzora-frontend.vercel.app/privacy-policy · https://pizzora-frontend.vercel.app/terms-and-conditions
- **Backend API & Socket.IO Server (Render)**: https://oibsip-webdev-l3-pizzora.onrender.com
- **Health Check Endpoint**: https://oibsip-webdev-l3-pizzora.onrender.com/api/health

---

## 1. Project Introduction & Objectives
PIZZORA bridges an editorial customer pizza-ordering storefront with a role-protected kitchen operations & inventory dashboard backed by a single MongoDB Atlas database:
- Deliver a responsive, artisan dining UX (`#FF6B2C` Orange, `#171717` Black, `#FFF9F2` Warm Cream) with Framer Motion micro-interactions.
- Enforce zero-trust backend pricing, JWT HTTP-only cookie authentication, email verification, and HMAC-verified Razorpay payments.
- Maintain accurate kitchen ingredient stock via transactional order deductions, idempotency keys, and automated scheduled low-stock email alerts.
- Provide live order lifecycle tracking (`Order Received` → `In Kitchen` → `Sent to Delivery` → `Delivered`) powered by authenticated Socket.IO rooms.

---

## 2. Features

### Customer Module
- **Storefront, Navigation & Legal Pages**: Hero showcase with quick section anchors (`Home`, `Menu`, `About`, `Contact`), global smooth scroll-to-top on route changes, floating Back-to-Top button, popular & best-selling collections, special offers with one-click promo codes (`PIZZORA20`, `HOTCRUST`, `WELCOME100`), testimonials, newsletter, searchable/filterable 6-category menu with pagination, and dedicated **Privacy Policy** (`/privacy-policy`) and **Terms & Conditions** (`/terms-and-conditions`) pages.
- **4-Step Pizza Customization Builder**: Interactive builder with **5 pizza bases**, **5 sauces**, **5 cheeses**, and **10 multi-select vegetables**, live layered SVG pizza visualizer, dynamic pricing, and edit-from-cart support.
- **Shopping Cart & Checkout**: Persisted MongoDB cart for authenticated customers (and `localStorage` for guests), automatic 5% GST & delivery fee calculation, coupon validation, saved addresses, and Razorpay Test Mode + Pay on Delivery options.
- **Authentication & Profile**: Email/password registration with email verification links, **Google Sign-In (OAuth 2.0)** via Google Identity Services (`POST /api/auth/google`), bcrypt password hashing, JWT HTTP-only cookies, forgot/reset password flow, profile & address management, and Customer Dashboard (`/dashboard`).
- **Live Order Tracking**: Real-time Socket.IO room updates on `/orders/:id/track` and `/dashboard` without refreshing.

### Admin Module
- **Isolated Admin Portal (`/admin/login`)**: Role-protected (`role: 'admin'`) login and routes blocking non-admin access (`403 Forbidden`).
- **Overview Dashboard (`/admin`)**: Real MongoDB KPIs (Revenue, Orders, Pending, Completed, Customers, Available Pizzas, Low-Stock Alerts) and interactive **Recharts** visualizations.
- **Product CRUD (`/admin/products`)**: Create, edit, delete, upload product images, toggle availability and best-seller status.
- **Inventory Management (`/admin/inventory`)**: Track stock for pizza bases, sauces, cheeses, and vegetables; prevent negative inventory; configure thresholds; inspect `InventoryTransaction` audit history; and run/review automated low-stock email alerts.
- **Order Management (`/admin/orders`)**: Search/filter orders, inspect custom toppings & delivery details, and advance order stages with strict transition validation and instant Socket.IO broadcasts.

---

## 3. Technology Stack
- **Frontend**: React 18, Vite, JavaScript ES6+, Tailwind CSS, Framer Motion, React Router DOM, Axios, React Hook Form, Zod, Lucide React, Socket.IO Client, Recharts, `@react-oauth/google`, Vitest + React Testing Library.
- **Backend**: Node.js, Express.js, MongoDB Atlas, Mongoose, JWT (`jsonwebtoken`), `bcrypt`, `google-auth-library`, Socket.IO, Nodemailer, `node-cron`, Razorpay SDK, Zod, Helmet, `express-rate-limit`, Jest + Supertest.

---

## 4. Architecture & Folder Structure

```text
WebDev-L3-Pizzora/
├── backend/
│   ├── scripts/
│   │   ├── createAdmin.js          # Controlled admin provisioning via env vars
│   │   └── seed.js                 # Idempotent 25-ingredient & 12-pizza seed script
│   ├── src/
│   │   ├── config/                 # env, MongoDB connection, Razorpay client
│   │   ├── controllers/            # HTTP request handlers
│   │   ├── jobs/                   # node-cron low-stock monitoring job
│   │   ├── middleware/             # auth, role, Zod validation, sanitization, error handling
│   │   ├── models/                 # 9 Mongoose schemas
│   │   ├── routes/                 # Modular REST endpoints
│   │   ├── services/               # Pricing, auth, cart, order, payment, inventory, email, admin
│   │   ├── sockets/                # Authenticated Socket.IO server & rooms
│   │   ├── templates/              # Nodemailer HTML email templates
│   │   ├── utils/                  # AppError, JWT/hash helpers, API response, seedData
│   │   ├── validators/             # Zod input schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                      # Jest + Supertest integration test suites
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/             # Layout, UI primitives, ScrollToTop, BackToTop, LegalDocumentLayout, GoogleAuthButton, PizzaCard/Visualizer, AdminLayout
│   │   ├── context/                # AuthContext, CartContext, SocketContext, ToastContext
│   │   ├── data/                   # Fallback catalogue & customization definitions
│   │   ├── pages/                  # Customer, Auth, Tracking, PrivacyPolicy, TermsConditions & Admin pages
│   │   ├── services/               # Axios API & Socket clients
│   │   ├── tests/                  # Vitest + Testing Library unit/component tests
│   │   ├── utils/                  # Razorpay script loader & reduced-motion scroll helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   └── .env.example
├── docs/
│   ├── API.md
│   ├── DEPLOYMENT.md
│   └── DEMO_CHECKLIST.md
├── screenshots/
├── render.yaml
├── .gitignore
└── README.md
```

---

## 5. Database Collections (MongoDB)
1. `users` — Customer & Admin accounts (`role`, `authProvider`, `googleId`, `isVerified`, `addresses`, hashed passwords)
2. `passwordresettokens` — Single-use SHA-256 hashed tokens with TTL expiration
3. `products` — Pizza catalogue items linked to `recipeIngredients`
4. `ingredients` — Bases, sauces, cheeses, vegetables with `stock` and `lowStockThreshold`
5. `inventorytransactions` — Full stock audit trail with `idempotencyKey` deduplication
6. `carts` — Persisted authenticated customer carts and coupons
7. `orders` — Order records with price/item snapshots, lifecycle status, and `statusHistory`
8. `payments` — Razorpay/COD transaction records and webhook deduplication IDs
9. `notifications` — Low-stock email alert audit log

---

## 6. Installation & Local Setup

```bash
# 1. Backend setup
cd backend
npm install
cp .env.example .env   # Fill MONGO_URI, JWT_SECRET, RAZORPAY_KEY_*, SMTP_*

# 2. Seed initial pizzas and ingredients
node scripts/seed.js

# 3. Create admin account (using environment variables)
ADMIN_EMAIL=admin@pizzora.in ADMIN_PASSWORD=YourStrongPassword123 node scripts/createAdmin.js

# 4. Start backend server (port 5000)
npm run dev

# 5. Frontend setup (in a new terminal)
cd ../frontend
npm install
cp .env.example .env
npm run dev
```

Visit Customer Storefront at `http://localhost:5173` and Admin Portal at `http://localhost:5173/admin/login`.

---

## 7. Environment Configuration
See [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example). **Never commit `.env` files or secret keys to GitHub.**

---

## 8. API & Deployment Documentation
- Complete REST & Socket.IO reference: [docs/API.md](docs/API.md)
- Production deployment (MongoDB Atlas + Render + Vercel): [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Demo & screenshot guide: [docs/DEMO_CHECKLIST.md](docs/DEMO_CHECKLIST.md)

---

## 9. Application Screenshots

### Customer Storefront & Builder
| Homepage | Menu & Dietary Filters |
|---|---|
| ![PIZZORA Homepage](screenshots/01-homepage.png) | ![Pizza Menu Filters](screenshots/02-menu-filters.png) |

| 4-Step Pizza Customization Builder | Cart, Coupons & Bill Summary |
|---|---|
| ![Pizza Customization Builder](screenshots/03-pizza-builder.png) | ![Shopping Cart Summary](screenshots/04-cart-checkout.png) |

| Mobile Responsive View (`375px`) |
|---|
| ![Mobile Responsive Menu](screenshots/11-mobile-responsive.png) |

### Admin Operations & Inventory Portal
| Admin Overview Dashboard (Recharts) | Kitchen Inventory Management |
|---|---|
| ![Admin Overview Dashboard](screenshots/07-admin-dashboard.png) | ![Admin Inventory Management](screenshots/08-admin-inventory.png) |

| Order Management & Live Kitchen Feed | Product Catalogue CRUD |
|---|---|
| ![Admin Order Management](screenshots/09-admin-orders.png) | ![Admin Product Management](screenshots/10-admin-products.png) |

---

## 10. Testing Instructions

```bash
# Backend integration & API tests (Jest + Supertest)
cd backend
npm test

# Frontend unit & component tests (Vitest + React Testing Library)
cd ../frontend
npm test

# Frontend production build check
npm run build
```

---

## 11. Oasis Infobyte Level 3 Acceptance Checklist

### Customer Module
- [x] User registration with email verification
- [x] JWT-based user authentication
- [x] Forgot password email reset link
- [x] Dashboard displaying available pizza varieties
- [x] Five pizza base options
- [x] Five sauce options
- [x] Cheese selection
- [x] Multiple vegetable selection
- [x] Order summary
- [x] Razorpay test-mode integration
- [x] Order status: Order Received
- [x] Order status: In Kitchen
- [x] Order status: Sent to Delivery
- [x] Real-time order status updates

### Admin Module
- [x] Separate admin login
- [x] Inventory dashboard
- [x] Pizza base stock management
- [x] Sauce stock management
- [x] Cheese stock management
- [x] Vegetable stock management
- [x] Automatic stock deduction after each order
- [x] Manual inventory updates
- [x] Configurable low-stock threshold
- [x] Scheduled stock monitoring (`node-cron`)
- [x] Automated email notifications (`Nodemailer`)
- [x] Order management panel
- [x] Admin order status updates
- [x] Real-time customer dashboard updates

---

## 12. Future Enhancements
- Delivery rider live GPS map tracking
- Multi-branch kitchen support & dynamic delivery radius pricing
- Automated Razorpay refund workflows for cancelled orders
- Loyalty reward points & customer order ratings/reviews
