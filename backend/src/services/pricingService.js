const Product = require('../models/Product');
const Ingredient = require('../models/Ingredient');
const AppError = require('../utils/appError');

const TAX_RATE = 0.05;
const STANDARD_DELIVERY_FEE = 49;
const FREE_DELIVERY_THRESHOLD = 999;

const COUPON_RULES = {
  PIZZORA20: {
    code: 'PIZZORA20',
    type: 'percent',
    value: 20,
    minSubtotal: 599,
    maxDiscount: 250,
  },
  HOTCRUST: {
    code: 'HOTCRUST',
    type: 'free_delivery',
    value: 0,
    minSubtotal: 499,
    maxDiscount: 49,
  },
  WELCOME100: {
    code: 'WELCOME100',
    type: 'flat',
    value: 100,
    minSubtotal: 699,
    maxDiscount: 100,
  },
};

const computeBillBreakdown = (subtotal, couponCode = '') => {
  if (subtotal <= 0) {
    return {
      subtotal: 0,
      discount: 0,
      couponCode: '',
      deliveryFee: 0,
      tax: 0,
      totalAmount: 0,
    };
  }

  let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  let discount = 0;
  let appliedCode = '';

  const normalized = String(couponCode || '').trim().toUpperCase();
  const rule = COUPON_RULES[normalized];

  if (rule && subtotal >= rule.minSubtotal) {
    appliedCode = rule.code;
    if (rule.type === 'percent') {
      discount = Math.min(Math.round((subtotal * rule.value) / 100), rule.maxDiscount);
    } else if (rule.type === 'flat') {
      discount = rule.value;
    } else if (rule.type === 'free_delivery') {
      deliveryFee = 0;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Math.round(discountedSubtotal * TAX_RATE);
  const totalAmount = discountedSubtotal + tax + deliveryFee;

  return {
    subtotal,
    discount,
    couponCode: appliedCode,
    deliveryFee,
    tax,
    totalAmount,
  };
};

/**
 * Resolves items against live MongoDB Products & Ingredients, ensuring availability
 * and calculating authoritative unit prices and totals.
 */
const resolveOrderItemsAndTotals = async (rawItems, couponCode = '') => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('At least one item is required to place an order.', 400);
  }

  const resolvedItems = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new AppError('Item quantity must be between 1 and 50.', 400);
    }

    if (raw.isCustom) {
      const cust = raw.customization || {};
      const baseId = cust.baseId || cust.base?.id || cust.base;
      const sauceId = cust.sauceId || cust.sauce?.id || cust.sauce;
      const cheeseId = cust.cheeseId || cust.cheese?.id || cust.cheese;
      const vegIds = Array.isArray(cust.vegetableIds)
        ? cust.vegetableIds
        : Array.isArray(cust.vegetables)
        ? cust.vegetables.map((v) => v.id || v._id || v)
        : [];

      const [baseDoc, sauceDoc, cheeseDoc, vegDocs] = await Promise.all([
        Ingredient.findById(baseId),
        Ingredient.findById(sauceId),
        Ingredient.findById(cheeseId),
        vegIds.length ? Ingredient.find({ _id: { $in: vegIds } }) : [],
      ]);

      if (!baseDoc || baseDoc.category !== 'base') {
        throw new AppError('Selected pizza base is invalid.', 400);
      }
      if (!sauceDoc || sauceDoc.category !== 'sauce') {
        throw new AppError('Selected pizza sauce is invalid.', 400);
      }
      if (!cheeseDoc || cheeseDoc.category !== 'cheese') {
        throw new AppError('Selected pizza cheese is invalid.', 400);
      }
      if (vegDocs.length !== vegIds.length) {
        throw new AppError('One or more selected vegetables are invalid.', 400);
      }

      const requiredIngredients = [baseDoc, sauceDoc, cheeseDoc, ...vegDocs];
      for (const ing of requiredIngredients) {
        if (!ing.isAvailable || ing.stock < quantity) {
          throw new AppError(
            `${ing.name} does not have enough stock for ${quantity} pizza(s).`,
            400
          );
        }
      }

      const unitPrice =
        baseDoc.price +
        sauceDoc.price +
        cheeseDoc.price +
        vegDocs.reduce((sum, v) => sum + v.price, 0);

      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      resolvedItems.push({
        product: null,
        isCustom: true,
        nameSnapshot: `Custom ${baseDoc.name.split(' ')[0]} Pizza`,
        imageSnapshot:
          'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
        unitPriceSnapshot: unitPrice,
        quantity,
        lineTotal,
        customization: {
          base: { ingredient: baseDoc._id, name: baseDoc.name, price: baseDoc.price },
          sauce: { ingredient: sauceDoc._id, name: sauceDoc.name, price: sauceDoc.price },
          cheese: { ingredient: cheeseDoc._id, name: cheeseDoc.name, price: cheeseDoc.price },
          vegetables: vegDocs.map((v) => ({
            ingredient: v._id,
            name: v.name,
            price: v.price,
          })),
        },
      });
    } else {
      const productId = raw.productId || raw.product;
      const productDoc = await Product.findById(productId);
      if (!productDoc) {
        throw new AppError('One or more selected pizzas no longer exist.', 404);
      }
      if (!productDoc.isAvailable) {
        throw new AppError(`${productDoc.name} is currently sold out.`, 400);
      }

      const lineTotal = productDoc.price * quantity;
      subtotal += lineTotal;

      resolvedItems.push({
        product: productDoc._id,
        isCustom: false,
        nameSnapshot: productDoc.name,
        imageSnapshot: productDoc.image,
        unitPriceSnapshot: productDoc.price,
        quantity,
        lineTotal,
      });
    }
  }

  const bill = computeBillBreakdown(subtotal, couponCode);
  return { resolvedItems, ...bill };
};

module.exports = {
  COUPON_RULES,
  computeBillBreakdown,
  resolveOrderItemsAndTotals,
};
