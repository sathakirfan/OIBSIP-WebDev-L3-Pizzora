# PIZZORA Deployment Guide

This guide prepares PIZZORA for production hosting using **MongoDB Atlas** (Database), **Render** (Node.js + Socket.IO Backend), and **Vercel** (React + Vite Frontend).

---

## 1. MongoDB Atlas Setup
1. Log in to MongoDB Atlas and ensure your cluster is active.
2. Under **Security → Database Access**, use a dedicated user with **Read and write to any database** privileges.
3. Under **Security → Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` for dynamic cloud PaaS hosts).
4. Copy your `mongodb+srv://...` connection string targeting the `/pizzora` database.

---

## 2. Backend Deployment (Render)
1. Push the repository to GitHub (`OIBSIP/WebDev-L3-Pizzora`). **Verify `.env` files are NOT committed.**
2. In Render, create a **New Web Service** (or import `render.yaml`):
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Configure Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-uri>`
   - `CLIENT_URL=https://<your-vercel-domain>.vercel.app` (comma-separate multiple origins if needed)
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRE=7d`
   - `JWT_COOKIE_EXPIRE=7`
   - `RAZORPAY_KEY_ID=rzp_test_<your_test_key>`
   - `RAZORPAY_KEY_SECRET=<your_test_secret>`
   - `RAZORPAY_WEBHOOK_SECRET=<your_webhook_secret>`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
4. After first deploy, run initial seeding & admin setup in Render Shell:
   ```bash
   node scripts/seed.js
   ADMIN_EMAIL=admin@yourdomain.com ADMIN_PASSWORD=StrongPassword123! node scripts/createAdmin.js
   ```
5. Verify live health endpoint: `https://<your-render-url>/api/health` returns `"connected": true`.

---

## 3. Frontend Deployment (Vercel)
1. In Vercel, import the repository and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Note: `frontend/vercel.json` is included so client-side routes (`/menu`, `/admin`, `/orders/:id/track`) rewrite cleanly to `/index.html`.
4. Add Environment Variables in Vercel:
   - `VITE_API_URL=https://<your-render-url>/api`
   - `VITE_SOCKET_URL=https://<your-render-url>`
   - `VITE_RAZORPAY_KEY_ID=rzp_test_<your_test_key>` *(never add `RAZORPAY_KEY_SECRET` to Vercel)*
5. Deploy and test:
   - Customer registration & email verification
   - Custom pizza builder & Razorpay Test Mode checkout (`success@razorpay` or card `4100 2800 0000 1007`)
   - Admin login at `/admin/login` and real-time status updates to `/orders/:id/track`.

---

## 4. Razorpay Webhook Setup (Optional Live Test)
1. In Razorpay Dashboard (**Test Mode** → **Webhooks**), add:
   - Webhook URL: `https://<your-render-url>/api/payments/webhook`
   - Secret: matching `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `order.paid`, `payment.failed`
