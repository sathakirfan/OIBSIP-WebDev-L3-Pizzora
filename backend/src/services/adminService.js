const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const Ingredient = require('../models/Ingredient');
const AppError = require('../utils/appError');
const { emitOrderStatusUpdate } = require('../sockets/socketServer');

const ALLOWED_TRANSITIONS = {
  'Order Received': ['In Kitchen'],
  'In Kitchen': ['Sent to Delivery'],
  'Sent to Delivery': ['Delivered'],
  Delivered: [],
};

const getDashboardAnalytics = async () => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    pendingOrders,
    completedOrders,
    revenueAgg,
    totalCustomers,
    availableProducts,
    lowStockItems,
    recentOrders,
    statusAgg,
    dailyAgg,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: { $ne: 'Delivered' } }),
    Order.countDocuments({ orderStatus: 'Delivered' }),
    Order.aggregate([
      {
        $match: {
          $or: [
            { paymentStatus: 'Successful' },
            { paymentMethod: 'cod', orderStatus: 'Delivered' },
          ],
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isAvailable: true }),
    Ingredient.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
      .sort({ stock: 1 })
      .lean(),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('orderNumber customerSnapshot totalAmount paymentStatus orderStatus createdAt')
      .lean(),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$paymentStatus', 'Successful'] },
                    { $eq: ['$orderStatus', 'Delivered'] },
                  ],
                },
                '$totalAmount',
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const ordersByStatus = [
    { status: 'Order Received', count: statusMap.get('Order Received') || 0 },
    { status: 'In Kitchen', count: statusMap.get('In Kitchen') || 0 },
    { status: 'Sent to Delivery', count: statusMap.get('Sent to Delivery') || 0 },
    { status: 'Delivered', count: statusMap.get('Delivered') || 0 },
  ];

  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]));
  const salesByDay = [];
  for (let i = 0; i < 7; i += 1) {
    const dt = new Date(sevenDaysAgo);
    dt.setDate(sevenDaysAgo.getDate() + i);
    const key = dt.toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    salesByDay.push({
      date: dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      orders: entry?.orders || 0,
      revenue: entry?.revenue || 0,
    });
  }

  return {
    metrics: {
      totalOrders,
      pendingOrders,
      completedOrders,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      totalCustomers,
      availableProducts,
      lowStockCount: lowStockItems.length,
    },
    lowStockItems,
    recentOrders,
    ordersByStatus,
    salesByDay,
  };
};

const listAdminOrders = async (query = {}) => {
  const { search, status, paymentStatus, page = 1, limit = 25 } = query;
  const filter = {};

  if (status && status !== 'All') {
    filter.orderStatus = status;
  }
  if (paymentStatus && paymentStatus !== 'All') {
    filter.paymentStatus = paymentStatus;
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'customerSnapshot.name': regex },
      { 'customerSnapshot.email': regex },
      { 'customerSnapshot.phone': regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const updateOrderStatus = async ({ orderId, newStatus, adminUser, note = '', io = null }) => {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError('Invalid order ID.', 400);
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  if (order.orderStatus === newStatus) {
    return order;
  }

  const allowedNext = ALLOWED_TRANSITIONS[order.orderStatus] || [];
  if (!allowedNext.includes(newStatus)) {
    throw new AppError(
      `Invalid status transition from "${order.orderStatus}" to "${newStatus}".`,
      400
    );
  }

  order.orderStatus = newStatus;
  order.statusHistory.push({
    status: newStatus,
    updatedAt: new Date(),
    updatedBy: adminUser._id,
    note: note || `Updated to ${newStatus} by kitchen admin`,
  });

  await order.save();

  emitOrderStatusUpdate(order);

  return order;
};

const listCustomers = async () => {
  const customers = await User.find({ role: 'customer' })
    .sort({ createdAt: -1 })
    .select('name email phone isVerified isActive addresses createdAt lastLoginAt')
    .lean();

  const orderStats = await Order.aggregate([
    {
      $group: {
        _id: '$customer',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [s._id.toString(), s]));

  return customers.map((c) => {
    const stats = statsMap.get(c._id.toString());
    return {
      ...c,
      orderCount: stats?.orderCount || 0,
      totalSpent: stats?.totalSpent || 0,
    };
  });
};

module.exports = {
  ALLOWED_TRANSITIONS,
  getDashboardAnalytics,
  listAdminOrders,
  updateOrderStatus,
  listCustomers,
};
