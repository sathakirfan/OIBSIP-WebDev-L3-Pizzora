const cartService = require('../services/cartService');
const { sendSuccess } = require('../utils/apiResponse');

const getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getCart(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Cart retrieved',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const cart = await cartService.addToCart(req.user._id, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Cart updated',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    const cart = await cartService.updateCartItem(
      req.user._id,
      req.params.itemId,
      req.body.quantity
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Cart item updated',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
};

const removeCartItem = async (req, res, next) => {
  try {
    const cart = await cartService.removeCartItem(req.user._id, req.params.itemId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Cart item removed',
      data: { cart },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
};
