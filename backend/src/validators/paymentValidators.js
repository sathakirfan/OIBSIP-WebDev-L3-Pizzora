const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const createPaymentOrderSchema = z.object({
  orderId: z.string().regex(objectIdRegex, 'Valid orderId is required'),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().regex(objectIdRegex, 'Valid orderId is required'),
  razorpay_order_id: z.string().trim().min(5, 'razorpay_order_id is required'),
  razorpay_payment_id: z.string().trim().min(5, 'razorpay_payment_id is required'),
  razorpay_signature: z.string().trim().min(10, 'razorpay_signature is required'),
});

const failPaymentSchema = z.object({
  orderId: z.string().regex(objectIdRegex, 'Valid orderId is required'),
  razorpay_order_id: z.string().trim().optional().default(''),
  reason: z.string().trim().max(300).optional().default('Payment cancelled or failed'),
});

module.exports = {
  createPaymentOrderSchema,
  verifyPaymentSchema,
  failPaymentSchema,
};
