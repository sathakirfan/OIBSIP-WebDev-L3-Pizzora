const authService = require('../services/authService');
const { sendSuccess } = require('../utils/apiResponse');

const getProfile = (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile retrieved',
    data: { user: req.user.toJSON() },
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const user = await authService.updateUserProfile(req.user._id, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    await authService.changeUserPassword(req.user._id, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Password changed successfully',
    });
  } catch (err) {
    return next(err);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const orders = await authService.getUserOrders(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Order history retrieved',
      data: { orders },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getOrders,
};
