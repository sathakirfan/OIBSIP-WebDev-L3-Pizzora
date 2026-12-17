const paymentService = require('../services/paymentService');
const { sendSuccess } = require('../utils/apiResponse');

const createPaymentOrder = async (req, res, next) => {
  try {
    const paymentOrder = await paymentService.createRazorpayOrder(
      req.user,
      req.body.orderId
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Razorpay payment order created',
      data: { paymentOrder },
    });
  } catch (err) {
    return next(err);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { order, alreadyConfirmed } = await paymentService.verifyRazorpayPayment(
      req.user,
      req.body
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: alreadyConfirmed
        ? 'Payment already verified'
        : 'Payment verified and order confirmed',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
};

const recordFailure = async (req, res, next) => {
  try {
    const { order } = await paymentService.recordPaymentFailure(req.user, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Payment failure recorded',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
};

const handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'] || '';

    const result = await paymentService.processRazorpayWebhook({
      rawBody: req.rawBody,
      signature,
      eventId,
      body: req.body,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Webhook processed',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  recordFailure,
  handleWebhook,
};
