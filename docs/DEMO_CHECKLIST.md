# PIZZORA Demo & Submission Checklist

## Screenshots to Capture (`screenshots/`)
Save crisp 1440px (desktop) and 375px (mobile) captures in `screenshots/`:
1. `01-homepage.png` — Hero, Popular Pizzas, Custom Promo, Offers
2. `02-menu-filters.png` — Pizza Menu with category tabs, veg/bestseller filters
3. `03-pizza-builder.png` — 4-step Pizza Customization Builder + live SVG preview
4. `04-cart-checkout.png` — Shopping Cart with coupons + Checkout form
5. `05-razorpay-checkout.png` — Razorpay Test Mode payment modal
6. `06-live-tracking.png` — Real-time order tracking stepper (`Live Tracking Active`)
7. `07-admin-dashboard.png` — Admin Overview with Recharts analytics
8. `08-admin-inventory.png` — Ingredient Stock, Low-Stock Warnings & History
9. `09-admin-orders.png` — Admin Order Management advancing live status

## 3-Minute Demo Video Walkthrough Script
1. **Storefront & Catalogue (0:00–0:35)**: Show Homepage, Menu search/veg/category filters, and mobile responsiveness.
2. **Custom Pizza Builder & Cart (0:35–1:15)**: Step through Base (5) → Sauce (5) → Cheese → Veggies, add to Cart, edit customization, apply `PIZZORA20`.
3. **Auth & Razorpay Test Payment (1:15–1:55)**: Show Customer Dashboard, Checkout, and complete Razorpay Test Mode payment (`success@razorpay` or card `4100 2800 0000 1007`).
4. **Admin & Real-Time Socket.IO (1:55–2:45)**: Place Customer `/orders/:id/track` side-by-side with `/admin/orders`; advance order from `Order Received` → `In Kitchen` → `Sent to Delivery` and show instant UI updates without page refresh.
5. **Inventory & Low-Stock Alerts (2:45–3:00)**: Show automatic stock deduction transaction log and automated low-stock email alert in `/admin/inventory`.
