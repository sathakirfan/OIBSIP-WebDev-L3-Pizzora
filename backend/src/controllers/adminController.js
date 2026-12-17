const authService = require('../services/authService');
const adminService = require('../services/adminService');
const { sendSuccess } = require('../utils/apiResponse');
const { setAuthCookie } = require('../utils/token');

const adminLogin = async (req, res, next) => {
  try {
    const { user, token } = await authService.loginUser({
      ...req.body,
      requiredRole: 'admin',
    });
    setAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin authenticated successfully',
      data: { user, token },
    });
  } catch (err) {
    return next(err);
  }
};

const getDashboard = async (_req, res, next) => {
  try {
    const dashboard = await adminService.getDashboardAnalytics();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin dashboard metrics retrieved',
      data: dashboard,
    });
  } catch (err) {
    return next(err);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const result = await adminService.listAdminOrders(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Orders retrieved',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const order = await adminService.updateOrderStatus({
      orderId: req.params.id,
      newStatus: req.body.status,
      adminUser: req.user,
      note: req.body.note,
      io,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `Order status updated to ${order.orderStatus}`,
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
};

const getCustomers = async (_req, res, next) => {
  try {
    const customers = await adminService.listCustomers();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Customers retrieved',
      data: { customers },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  adminLogin,
  getDashboard,
  getOrders,
  updateOrderStatus,
  getCustomers,
};
