const express = require('express');
const paymentController = require('../controllers/paymentController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createPaymentOrderSchema,
  verifyPaymentSchema,
  failPaymentSchema,
} = require('../validators/paymentValidators');

const router = express.Router();

router.post('/webhook', paymentController.handleWebhook);

router.post(
  '/create-order',
  protect,
  requireVerified,
  validateBody(createPaymentOrderSchema),
  paymentController.createPaymentOrder
);

router.post(
  '/verify',
  protect,
  validateBody(verifyPaymentSchema),
  paymentController.verifyPayment
);

router.post(
  '/fail',
  protect,
  validateBody(failPaymentSchema),
  paymentController.recordFailure
);

module.exports = router;
