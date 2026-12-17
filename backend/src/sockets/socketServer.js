const { Server } = require('socket.io');
const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Order = require('../models/Order');
const { COOKIE_NAME, verifyJwt } = require('../utils/token');

let ioInstance = null;

const parseCookieHeader = (cookieHeader = '') => {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
};

const extractSocketToken = (socket) => {
  if (socket.handshake.auth?.token) {
    return socket.handshake.auth.token;
  }
  const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
  if (cookies[COOKIE_NAME]) {
    return cookies[COOKIE_NAME];
  }
  const authHeader = socket.handshake.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyJwt(token);
      const user = await User.findById(decoded.sub).select('name email role isActive');
      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (socket.user.role === 'admin') {
      socket.join('admin:kitchen');
    }

    socket.on('order:join', async (orderId, ack) => {
      try {
        if (!mongoose.isValidObjectId(orderId)) {
          return ack?.({ ok: false, error: 'Invalid order ID' });
        }

        const order = await Order.findById(orderId).select('customer orderStatus');
        if (!order) {
          return ack?.({ ok: false, error: 'Order not found' });
        }

        const isOwner = order.customer.toString() === userId;
        const isAdmin = socket.user.role === 'admin';
        if (!isOwner && !isAdmin) {
          return ack?.({ ok: false, error: 'Unauthorized room access' });
        }

        await socket.join(`order:${orderId}`);
        return ack?.({ ok: true, orderStatus: order.orderStatus });
      } catch (err) {
        return ack?.({ ok: false, error: err.message || 'Unable to join room' });
      }
    });

    socket.on('order:leave', async (orderId) => {
      if (orderId) {
        await socket.leave(`order:${orderId}`);
      }
    });

    socket.on('disconnect', () => {
      // Room cleanup is handled automatically by Socket.IO
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => ioInstance;

const emitOrderStatusUpdate = (order) => {
  const io = getIO();
  if (!io || !order) return;

  const payload = {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory,
    estimatedDeliveryAt: order.estimatedDeliveryAt,
    updatedAt: new Date().toISOString(),
  };

  io.to(`order:${order._id.toString()}`).emit('order:statusUpdated', payload);
  io.to(`user:${order.customer.toString()}`).emit('order:statusUpdated', payload);
  io.to('admin:kitchen').emit('admin:orderUpdated', {
    ...payload,
    customerName: order.customerSnapshot?.name,
    totalAmount: order.totalAmount,
  });
};

const emitNewKitchenOrder = (order) => {
  const io = getIO();
  if (!io || !order) return;

  io.to('admin:kitchen').emit('admin:newOrder', {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    customerName: order.customerSnapshot?.name,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt,
  });
};

module.exports = {
  initSocketServer,
  getIO,
  emitOrderStatusUpdate,
  emitNewKitchenOrder,
};
