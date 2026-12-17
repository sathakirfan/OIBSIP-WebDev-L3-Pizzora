const { z } = require('zod');
const { PRODUCT_CATEGORIES } = require('../models/Product');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdField = z.string().regex(objectIdRegex, 'Invalid ID format');

const imageField = z
  .string()
  .trim()
  .refine(
    (val) => /^https?:\/\/.+/.test(val) || /^data:image\/(png|jpeg|jpg|webp);base64,/.test(val),
    'Image must be a valid HTTP(S) URL or uploaded PNG/JPG/WebP image'
  );

const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(PRODUCT_CATEGORIES),
  description: z.string().trim().min(10).max(600),
  price: z.number().positive(),
  image: imageField,
  isVegetarian: z.boolean().optional().default(true),
  isBestSeller: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  prepTimeMins: z.number().int().min(5).max(120).optional().default(20),
  calories: z.number().int().min(100).max(3000).optional().default(780),
  tags: z.array(z.string().trim()).optional().default([]),
});

const productUpdateSchema = productCreateSchema.partial();

const customSelectionSchema = z.object({
  baseId: objectIdField,
  sauceId: objectIdField,
  cheeseId: objectIdField,
  vegetableIds: z.array(objectIdField).optional().default([]),
});

const addToCartSchema = z.object({
  action: z.enum(['add', 'apply-coupon', 'remove-coupon']).optional().default('add'),
  couponCode: z.string().trim().max(30).optional(),
  productId: objectIdField.optional(),
  isCustom: z.boolean().optional().default(false),
  quantity: z.number().int().min(1).max(50).optional().default(1),
  customization: customSelectionSchema.optional(),
});

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

const createOrderSchema = z.object({
  customerInfo: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      email: z.string().trim().email().optional(),
      phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional(),
    })
    .optional(),
  deliveryAddress: z.object({
    street: z.string().trim().min(5, 'Street address is required').max(200),
    landmark: z.string().trim().max(120).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(80),
    state: z.string().trim().min(2, 'State is required').max(80),
    postalCode: z.string().trim().regex(/^\d{6}$/, 'Valid 6-digit PIN code is required'),
  }),
  deliveryNotes: z.string().trim().max(250).optional().default(''),
  paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
  couponCode: z.string().trim().max(30).optional().default(''),
  items: z
    .array(
      z.object({
        productId: objectIdField.optional(),
        isCustom: z.boolean().optional().default(false),
        quantity: z.number().int().min(1).max(50),
        customization: customSelectionSchema.optional(),
      })
    )
    .optional(),
});

module.exports = {
  productCreateSchema,
  productUpdateSchema,
  addToCartSchema,
  updateCartItemSchema,
  createOrderSchema,
};
