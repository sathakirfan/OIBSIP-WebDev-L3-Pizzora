const mongoose = require('mongoose');
const Ingredient = require('../models/Ingredient');
const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryTransaction = require('../models/InventoryTransaction');
const AppError = require('../utils/appError');

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const listInventory = async (query = {}) => {
  const filter = {};
  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }

  const ingredients = await Ingredient.find(filter)
    .sort({ category: 1, name: 1 })
    .lean();

  return ingredients.map((item) => ({
    ...item,
    isLowStock: item.stock <= item.lowStockThreshold,
  }));
};

const getLowStockIngredients = async () => {
  const items = await Ingredient.find({
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
  })
    .sort({ stock: 1 })
    .lean();

  return items.map((item) => ({
    ...item,
    isLowStock: true,
  }));
};

const createIngredient = async (payload, adminUserId) => {
  const baseSlug = slugify(`${payload.category}-${payload.name}`);
  const existing = await Ingredient.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const ingredient = await Ingredient.create({
    ...payload,
    slug,
  });

  await InventoryTransaction.create({
    ingredient: ingredient._id,
    type: 'initial',
    quantityChange: ingredient.stock,
    previousStock: 0,
    newStock: ingredient.stock,
    performedBy: adminUserId,
    reason: 'Created by admin',
  });

  return ingredient;
};

const updateIngredientStock = async (id, payload, adminUserId) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid ingredient ID.', 400);
  }

  const ingredient = await Ingredient.findById(id);
  if (!ingredient) {
    throw new AppError('Ingredient not found.', 404);
  }

  const previousStock = ingredient.stock;
  let newStock = previousStock;
  let txType = 'manual_adjustment';

  if (payload.mode && payload.quantity !== undefined) {
    const qty = Number(payload.quantity);
    if (payload.mode === 'set') {
      newStock = qty;
    } else if (payload.mode === 'add') {
      newStock = previousStock + qty;
      txType = 'restock';
    } else if (payload.mode === 'reduce') {
      newStock = previousStock - qty;
    }

    if (newStock < 0) {
      throw new AppError(
        `Cannot reduce stock below 0 (current stock: ${previousStock}).`,
        400
      );
    }

    ingredient.stock = newStock;
    if (newStock === 0) {
      ingredient.isAvailable = false;
    }
  }

  if (payload.lowStockThreshold !== undefined) {
    ingredient.lowStockThreshold = payload.lowStockThreshold;
  }
  if (payload.isAvailable !== undefined) {
    ingredient.isAvailable = payload.isAvailable;
  }
  if (payload.price !== undefined) {
    ingredient.price = payload.price;
  }

  await ingredient.save();

  if (newStock !== previousStock) {
    await InventoryTransaction.create({
      ingredient: ingredient._id,
      type: txType,
      quantityChange: newStock - previousStock,
      previousStock,
      newStock,
      performedBy: adminUserId,
      reason: payload.reason || 'Manual stock update',
    });
  }

  return {
    ...ingredient.toObject(),
    isLowStock: ingredient.stock <= ingredient.lowStockThreshold,
  };
};

const getInventoryHistory = async (limit = 50) => {
  return InventoryTransaction.find()
    .sort({ createdAt: -1 })
    .limit(Math.min(200, Math.max(1, Number(limit) || 50)))
    .populate('ingredient', 'name category unit')
    .populate('performedBy', 'name email')
    .populate('order', 'orderNumber')
    .lean();
};

const collectOrderIngredientRequirements = async (order, session = null) => {
  const counts = new Map();
  const addReq = (ingId, qty) => {
    if (!ingId || qty <= 0) return;
    const key = ingId.toString();
    counts.set(key, (counts.get(key) || 0) + qty);
  };

  const productIds = order.items
    .filter((item) => !item.isCustom && item.product)
    .map((item) => item.product);

  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } })
        .select('recipeIngredients')
        .session(session)
        .lean()
    : [];

  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  for (const item of order.items) {
    const qty = Number(item.quantity) || 1;
    if (item.isCustom && item.customization) {
      addReq(item.customization.base?.ingredient, qty);
      addReq(item.customization.sauce?.ingredient, qty);
      addReq(item.customization.cheese?.ingredient, qty);
      for (const veg of item.customization.vegetables || []) {
        addReq(veg.ingredient, qty);
      }
    } else if (!item.isCustom && item.product) {
      const prod = productMap.get(item.product.toString());
      for (const rec of prod?.recipeIngredients || []) {
        addReq(rec.ingredient, (Number(rec.quantity) || 1) * qty);
      }
    }
  }

  return counts;
};

const executeStockDeduction = async (orderId, performedBy = null, session = null) => {
  const order = await Order.findById(orderId).session(session);
  if (!order) {
    throw new AppError('Order not found for inventory deduction.', 404);
  }

  if (order.inventoryDeducted) {
    return { deducted: false, alreadyDeducted: true, itemsUpdated: 0 };
  }

  const requirements = await collectOrderIngredientRequirements(order, session);
  let itemsUpdated = 0;

  for (const [ingId, qtyNeeded] of requirements.entries()) {
    const idempotencyKey = `order:${order._id.toString()}:ing:${ingId}`;
    const existingTx = await InventoryTransaction.findOne({ idempotencyKey }).session(session);
    if (existingTx) {
      continue;
    }

    const ingredient = await Ingredient.findById(ingId).session(session);
    if (!ingredient) {
      continue;
    }

    if (ingredient.stock < qtyNeeded) {
      throw new AppError(
        `Insufficient stock for ${ingredient.name}: needed ${qtyNeeded}, available ${ingredient.stock}.`,
        400
      );
    }

    const previousStock = ingredient.stock;
    const newStock = previousStock - qtyNeeded;
    ingredient.stock = newStock;
    if (newStock === 0) {
      ingredient.isAvailable = false;
    }
    await ingredient.save({ session });

    await InventoryTransaction.create(
      [
        {
          ingredient: ingredient._id,
          type: 'order_deduction',
          quantityChange: -qtyNeeded,
          previousStock,
          newStock,
          order: order._id,
          performedBy,
          reason: `Automatic deduction for order ${order.orderNumber}`,
          idempotencyKey,
        },
      ],
      { session }
    );

    itemsUpdated += 1;
  }

  order.inventoryDeducted = true;
  await order.save({ session });

  return { deducted: true, alreadyDeducted: false, itemsUpdated };
};

/**
 * Atomically deducts ingredient stock for a confirmed order using MongoDB transactions
 * when supported, with idempotency keys preventing duplicate deductions on retries.
 */
const deductStockForOrder = async (orderId, performedBy = null) => {
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await executeStockDeduction(orderId, performedBy, session);
      });
    } catch (txErr) {
      const msg = String(txErr?.message || '');
      if (msg.includes('Transaction numbers are only allowed on a replica set')) {
        result = await executeStockDeduction(orderId, performedBy, null);
      } else {
        throw txErr;
      }
    }
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  listInventory,
  getLowStockIngredients,
  createIngredient,
  updateIngredientStock,
  getInventoryHistory,
  deductStockForOrder,
};
