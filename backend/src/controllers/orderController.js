const orderService = require('../services/orderService');
const { sendSuccess } = require('../utils/apiResponse');

const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createCustomerOrder(req.user, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Order created successfully',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const orders = await orderService.getCustomerOrders(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Customer orders retrieved',
      data: { orders },
    });
  } catch (err) {
    return next(err);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getAuthorizedOrder(req.params.id, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Order retrieved',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
};

const trackOrder = async (req, res, next) => {
  try {
    const tracking = await orderService.getOrderTracking(req.params.id, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Order tracking retrieved',
      data: { tracking },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  trackOrder,
};
