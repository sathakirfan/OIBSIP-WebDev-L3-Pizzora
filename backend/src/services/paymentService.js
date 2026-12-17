const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Cart = require('../models/Cart');
const env = require('../config/env');
const AppError = require('../utils/appError');
const { getRazorpayClient } = require('../config/razorpay');
const { deductStockForOrder } = require('./inventoryService');
const { checkAndSendLowStockAlerts } = require('./stockAlertService');
const { emitNewKitchenOrder, emitOrderStatusUpdate } = require('../sockets/socketServer');

const safeCompareHex = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const computeRazorpaySignature = (razorpayOrderId, razorpayPaymentId, secret) =>
  crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

const computeWebhookSignature = (rawBody, webhookSecret) =>
  crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

const confirmPaidOrder = async ({ order, payment, razorpayPaymentId, razorpaySignature }) => {
  if (order.paymentStatus === 'Successful') {
    return { order, payment, alreadyConfirmed: true };
  }

  payment.razorpayPaymentId = razorpayPaymentId;
  if (razorpaySignature) {
    payment.razorpaySignature = razorpaySignature;
  }
  payment.status = 'Successful';
  payment.paidAt = new Date();
  await payment.save();

  order.paymentStatus = 'Successful';
  order.statusHistory.push({
    status: order.orderStatus,
    updatedAt: new Date(),
    updatedBy: order.customer,
    note: `Payment verified (${razorpayPaymentId})`,
  });
  await order.save();

  await Cart.updateOne(
    { user: order.customer },
    { $set: { items: [], couponCode: '' } }
  );

  await deductStockForOrder(order._id, order.customer);
  checkAndSendLowStockAlerts({ force: false }).catch((err) => {
    console.error('[PaymentService] Low-stock check warning:', err.message);
  });

  const refreshedOrder = await Order.findById(order._id);
  const finalOrder = refreshedOrder || order;
  emitOrderStatusUpdate(finalOrder);
  emitNewKitchenOrder(finalOrder);

  return { order: finalOrder, payment, alreadyConfirmed: false };
};

const createRazorpayOrder = async (user, orderId, razorpayClientOverride = null) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (order.customer.toString() !== user._id.toString()) {
    throw new AppError('You do not have permission to pay for this order.', 403);
  }
  if (order.paymentMethod !== 'razorpay') {
    throw new AppError('This order is not configured for Razorpay payment.', 400);
  }
  if (order.paymentStatus === 'Successful') {
    throw new AppError('This order has already been paid.', 400);
  }

  // Idempotency: reuse existing pending Razorpay order if already generated for same amount
  const existingPayment = await Payment.findOne({
    order: order._id,
    gateway: 'razorpay',
    status: 'Pending',
  });

  if (existingPayment?.razorpayOrderId && existingPayment.amount === order.totalAmount) {
    return {
      orderId: order._id,
      orderNumber: order.orderNumber,
      razorpayOrderId: existingPayment.razorpayOrderId,
      amount: Math.round(order.totalAmount * 100),
      currency: existingPayment.currency,
      keyId: env.razorpayKeyId,
      prefill: {
        name: order.customerSnapshot.name,
        email: order.customerSnapshot.email,
        contact: order.customerSnapshot.phone,
      },
    };
  }

  const client = razorpayClientOverride || getRazorpayClient();
  if (!client) {
    throw new AppError(
      'Razorpay Test Mode credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in backend/.env.',
      503
    );
  }

  const amountInPaise = Math.round(order.totalAmount * 100);
  if (amountInPaise < 100) {
    throw new AppError('Payment amount must be at least 100 paise (₹1).', 400);
  }

  let rzpOrder;
  try {
    rzpOrder = await client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        pizzoraOrderId: order._id.toString(),
        customerId: user._id.toString(),
      },
    });
  } catch (err) {
    const statusCode = err?.statusCode === 401 ? 401 : 500;
    const message =
      err?.error?.description || err?.message || 'Failed to create Razorpay order.';
    throw new AppError(message, statusCode);
  }

  await Payment.create({
    order: order._id,
    customer: user._id,
    gateway: 'razorpay',
    razorpayOrderId: rzpOrder.id,
    amount: order.totalAmount,
    currency: rzpOrder.currency || 'INR',
    status: 'Pending',
  });

  return {
    orderId: order._id,
    orderNumber: order.orderNumber,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency || 'INR',
    keyId: env.razorpayKeyId,
    prefill: {
      name: order.customerSnapshot.name,
      email: order.customerSnapshot.email,
      contact: order.customerSnapshot.phone,
    },
  };
};

const verifyRazorpayPayment = async (user, payload) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = payload;

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (order.customer.toString() !== user._id.toString()) {
    throw new AppError('Unauthorized payment verification attempt.', 403);
  }

  const payment = await Payment.findOne({
    order: order._id,
    razorpayOrderId: razorpay_order_id,
  });

  if (!payment) {
    throw new AppError('Matching payment record not found.', 404);
  }

  // Idempotent return if already confirmed with this payment ID
  if (payment.status === 'Successful' && payment.razorpayPaymentId === razorpay_payment_id) {
    return {
      order,
      payment,
      alreadyConfirmed: true,
    };
  }

  const expectedSignature = computeRazorpaySignature(
    razorpay_order_id,
    razorpay_payment_id,
    env.razorpayKeySecret
  );

  const isValidSignature = safeCompareHex(expectedSignature, razorpay_signature);
  if (!isValidSignature) {
    payment.status = 'Failed';
    payment.failureReason = 'Invalid Razorpay signature';
    await payment.save();

    order.paymentStatus = 'Failed';
    await order.save();

    throw new AppError('Payment signature verification failed.', 400);
  }

  return confirmPaidOrder({
    order,
    payment,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });
};

const recordPaymentFailure = async (user, { orderId, razorpay_order_id, reason }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  if (order.customer.toString() !== user._id.toString()) {
    throw new AppError('Unauthorized payment update.', 403);
  }
  if (order.paymentStatus === 'Successful') {
    return { order };
  }

  order.paymentStatus = 'Failed';
  await order.save();

  if (razorpay_order_id) {
    await Payment.updateOne(
      { order: order._id, razorpayOrderId: razorpay_order_id, status: { $ne: 'Successful' } },
      { $set: { status: 'Failed', failureReason: reason } }
    );
  }

  return { order };
};

const processRazorpayWebhook = async ({ rawBody, signature, eventId, body }) => {
  if (!env.razorpayWebhookSecret) {
    throw new AppError('Razorpay webhook secret is not configured.', 503);
  }
  if (!signature || !rawBody) {
    throw new AppError('Missing webhook signature or payload.', 400);
  }

  const expected = computeWebhookSignature(rawBody, env.razorpayWebhookSecret);
  if (!safeCompareHex(expected, signature)) {
    throw new AppError('Invalid Razorpay webhook signature.', 400);
  }

  if (eventId) {
    const duplicate = await Payment.findOne({ webhookEventId: eventId });
    if (duplicate) {
      return { processed: true, duplicate: true };
    }
  }

  const event = body?.event;
  const paymentEntity = body?.payload?.payment?.entity;
  const rzpOrderId = paymentEntity?.order_id;
  const rzpPaymentId = paymentEntity?.id;

  if (!rzpOrderId) {
    return { processed: false, reason: 'No order_id in webhook payload' };
  }

  const payment = await Payment.findOne({ razorpayOrderId: rzpOrderId });
  if (!payment) {
    return { processed: false, reason: 'Payment record not found' };
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    return { processed: false, reason: 'Order record not found' };
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (eventId) {
      payment.webhookEventId = eventId;
    }
    await confirmPaidOrder({
      order,
      payment,
      razorpayPaymentId: rzpPaymentId || payment.razorpayPaymentId || 'webhook_captured',
      razorpaySignature: '',
    });
    return { processed: true, duplicate: false };
  }

  if (event === 'payment.failed' && payment.status !== 'Successful') {
    payment.status = 'Failed';
    payment.failureReason = paymentEntity?.error_description || 'Webhook payment failed';
    if (eventId) payment.webhookEventId = eventId;
    await payment.save();

    order.paymentStatus = 'Failed';
    await order.save();
    return { processed: true, duplicate: false };
  }

  return { processed: true, duplicate: false };
};

module.exports = {
  computeRazorpaySignature,
  computeWebhookSignature,
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordPaymentFailure,
  processRazorpayWebhook,
};
