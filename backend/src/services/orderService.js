const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Payment = require('../models/Payment');
const AppError = require('../utils/appError');
const { resolveOrderItemsAndTotals } = require('./pricingService');
const { deductStockForOrder } = require('./inventoryService');
const { checkAndSendLowStockAlerts } = require('./stockAlertService');
const { emitNewKitchenOrder } = require('../sockets/socketServer');

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PZ-${datePart}-${randomPart}`;
};

const createCustomerOrder = async (user, payload) => {
  let rawItems = payload.items;
  let couponCode = payload.couponCode || '';

  if (!rawItems || rawItems.length === 0) {
    const dbCart = await Cart.findOne({ user: user._id }).lean();
    if (!dbCart || !dbCart.items.length) {
      throw new AppError('Your cart is empty.', 400);
    }
    rawItems = dbCart.items.map((item) => ({
      productId: item.product,
      isCustom: item.isCustom,
      quantity: item.quantity,
      customization: item.isCustom
        ? {
            baseId: item.customization?.base,
            sauceId: item.customization?.sauce,
            cheeseId: item.customization?.cheese,
            vegetableIds: item.customization?.vegetables || [],
          }
        : undefined,
    }));
    if (!couponCode) {
      couponCode = dbCart.couponCode || '';
    }
  }

  const {
    resolvedItems,
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    deliveryFee,
    tax,
    totalAmount,
  } = await resolveOrderItemsAndTotals(rawItems, couponCode);

  const customerSnapshot = {
    name: payload.customerInfo?.name || user.name,
    email: payload.customerInfo?.email || user.email,
    phone: payload.customerInfo?.phone || user.phone,
  };

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: user._id,
    customerSnapshot,
    items: resolvedItems,
    deliveryAddress: payload.deliveryAddress,
    deliveryNotes: payload.deliveryNotes || '',
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    deliveryFee,
    tax,
    totalAmount,
    paymentMethod: payload.paymentMethod || 'razorpay',
    paymentStatus: 'Pending',
    orderStatus: 'Order Received',
    statusHistory: [
      {
        status: 'Order Received',
        updatedAt: new Date(),
        updatedBy: user._id,
        note: 'Order created and awaiting kitchen confirmation',
      },
    ],
    estimatedDeliveryAt: new Date(Date.now() + 35 * 60 * 1000),
  });

  if (order.paymentMethod === 'cod') {
    try {
      await deductStockForOrder(order._id, user._id);
      order.inventoryDeducted = true;
    } catch (err) {
      await Order.deleteOne({ _id: order._id });
      throw err;
    }

    await Payment.create({
      order: order._id,
      customer: user._id,
      gateway: 'cod',
      amount: order.totalAmount,
      currency: 'INR',
      status: 'Pending',
    });

    await Cart.updateOne(
      { user: user._id },
      { $set: { items: [], couponCode: '' } }
    );

    checkAndSendLowStockAlerts({ force: false }).catch((err) => {
      console.error('[OrderService] Low-stock check warning:', err.message);
    });

    emitNewKitchenOrder(order);
  }

  return order;
};

const getCustomerOrders = async (userId) => {
  return Order.find({ customer: userId }).sort({ createdAt: -1 }).lean();
};

const getAuthorizedOrder = async (orderId, user) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError('Invalid order ID.', 400);
  }

  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const isOwner = order.customer.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw new AppError('You do not have permission to view this order.', 403);
  }

  return order;
};

const getOrderTracking = async (orderId, user) => {
  const order = await getAuthorizedOrder(orderId, user);
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    statusHistory: order.statusHistory,
    items: order.items,
    deliveryAddress: order.deliveryAddress,
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    tax: order.tax,
    totalAmount: order.totalAmount,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    createdAt: order.createdAt,
  };
};

module.exports = {
  createCustomerOrder,
  getCustomerOrders,
  getAuthorizedOrder,
  getOrderTracking,
};
