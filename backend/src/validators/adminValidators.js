const { z } = require('zod');
const { ORDER_STATUSES } = require('../models/Order');

const createIngredientSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(['base', 'sauce', 'cheese', 'vegetable']),
  description: z.string().trim().max(300).optional().default(''),
  price: z.number().min(0),
  stock: z.number().int().min(0),
  unit: z.string().trim().min(1).max(30).optional().default('portions'),
  lowStockThreshold: z.number().int().min(0).optional().default(20),
  isAvailable: z.boolean().optional().default(true),
});

const updateInventorySchema = z.object({
  mode: z.enum(['set', 'add', 'reduce']).optional(),
  quantity: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  price: z.number().min(0).optional(),
  reason: z.string().trim().max(250).optional().default('Manual admin update'),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(250).optional().default(''),
});

module.exports = {
  createIngredientSchema,
  updateInventorySchema,
  updateOrderStatusSchema,
};
