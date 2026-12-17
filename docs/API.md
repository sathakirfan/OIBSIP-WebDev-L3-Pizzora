# PIZZORA REST & Socket.IO API Documentation

Base URL: `http://localhost:5000/api` (Development) | `https://<your-render-service>.onrender.com/api` (Production)

All responses follow a standardized JSON envelope:
```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

---

## 1. Health Check
- `GET /api/health` — Returns service uptime, environment, and MongoDB connection state.

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a customer account (`name`, `email`, `phone`, `password`, `confirmPassword`), hashes password with `bcrypt`, sends verification email, sets HTTP-only `pizzora_token` cookie.
- `POST /api/auth/login` — Authenticate customer (`email`, `password`).
- `POST /api/auth/logout` — Clears `pizzora_token` cookie.
- `POST /api/auth/verify-email` — Verifies email token (`{ token }`).
- `POST /api/auth/resend-verification` *(Auth)* — Sends a fresh verification link.
- `POST /api/auth/forgot-password` — Generates a 30-minute SHA-256 hashed reset token and sends reset link.
- `POST /api/auth/reset-password` — Resets password (`{ token, password, confirmPassword }`) and invalidates token.
- `GET /api/auth/me` *(Auth)* — Returns authenticated user profile.

## 3. Customer Profile (`/api/users`) *(Auth Required)*
- `GET /api/users/profile` — Get current customer profile.
- `PUT /api/users/profile` — Update `name`, `phone`, and saved `addresses[]`.
- `PUT /api/users/change-password` — Change password (`currentPassword`, `newPassword`, `confirmNewPassword`).
- `GET /api/users/orders` — List authenticated customer's order history.

## 4. Products & Customization Options (`/api/products`)
- `GET /api/products` — Query menu pizzas (`category`, `search`, `vegetarian`, `bestSeller`, `popular`, `available`, `sort`, `page`, `limit`).
- `GET /api/products/customization-options` — Returns live MongoDB ingredients grouped by `bases`, `sauces`, `cheeses`, and `vegetables`.
- `GET /api/products/:id` — Get single pizza by MongoDB ID or slug.
- `POST /api/products` *(Admin)* — Create new pizza.
- `PUT /api/products/:id` *(Admin)* — Update pizza fields, pricing, category, or availability.
- `DELETE /api/products/:id` *(Admin)* — Delete pizza.

## 5. Shopping Cart (`/api/cart`) *(Auth Required)*
- `GET /api/cart` — Get persisted cart with live server-computed bill summary.
- `POST /api/cart` — Add regular or customized pizza, or apply/remove coupons (`action: 'add' | 'apply-coupon' | 'remove-coupon'`).
- `PUT /api/cart/:itemId` — Update cart item quantity.
- `DELETE /api/cart/:itemId` — Remove item (or `DELETE /api/cart/clear` to empty cart).

## 6. Orders (`/api/orders`) *(Auth Required)*
- `POST /api/orders` *(Auth + Verified Email)* — Validates address & items against MongoDB, computes authoritative totals on server, creates order.
- `GET /api/orders/my-orders` — List authenticated user's orders.
- `GET /api/orders/:id` — Get order details (owner or admin only).
- `GET /api/orders/:id/track` — Get order status progression & timeline (owner or admin only).

## 7. Payments (`/api/payments`)
- `POST /api/payments/create-order` *(Auth + Verified Email)* — Creates Razorpay Test Mode order (`amount >= 100` paise) idempotently.
- `POST /api/payments/verify` *(Auth)* — Verifies HMAC SHA-256 signature (`razorpay_order_id|razorpay_payment_id`), confirms order, triggers transactional inventory deduction, clears cart.
- `POST /api/payments/fail` *(Auth)* — Records failed/dismissed payment attempt.
- `POST /api/payments/webhook` — Verifies raw-body `x-razorpay-signature` and processes `payment.captured`, `order.paid`, and `payment.failed` idempotently.

## 8. Inventory (`/api/inventory`) *(Admin Required)*
- `GET /api/inventory` — List all ingredients (`?category=base|sauce|cheese|vegetable`).
- `POST /api/inventory` — Add new ingredient.
- `PUT /api/inventory/:id` — Adjust stock (`mode: 'add'|'reduce'|'set'`), update `lowStockThreshold`, or toggle availability (prevents negative stock).
- `GET /api/inventory/low-stock` — List ingredients at or below threshold.
- `GET /api/inventory/history` — Retrieve `InventoryTransaction` audit trail.
- `POST /api/inventory/check-alerts` — Trigger immediate low-stock email alert scan.
- `GET /api/inventory/notifications` — List sent/logged low-stock alert notifications.

## 9. Admin Operations (`/api/admin`)
- `POST /api/admin/login` — Separate admin-only login (returns `403` for non-admin accounts).
- `GET /api/admin/dashboard` *(Admin)* — Returns KPI metrics, low-stock items, recent orders, 7-day sales data, and lifecycle breakdown.
- `GET /api/admin/orders` *(Admin)* — Search & filter all customer orders.
- `PUT /api/admin/orders/:id/status` *(Admin)* — Enforce forward transitions (`Order Received` → `In Kitchen` → `Sent to Delivery` → `Delivered`) and emit real-time Socket.IO event.
- `GET /api/admin/customers` *(Admin)* — List registered customers with order stats.

## 10. Socket.IO Events
- Connection authenticates via HTTP-only `pizzora_token` cookie or `handshake.auth.token`.
- Rooms: `user:<userId>`, `admin:kitchen` (admin only), and `order:<orderId>` (verified owner or admin via `order:join`).
- Server broadcasts:
  - `order:statusUpdated` → sent to `order:<orderId>` & `user:<customerId>`.
  - `admin:newOrder` / `admin:orderUpdated` → sent to `admin:kitchen`.
