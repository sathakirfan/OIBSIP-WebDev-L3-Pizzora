const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Ingredient = require('../models/Ingredient');
const AppError = require('../utils/appError');
const { COUPON_RULES, computeBillBreakdown } = require('./pricingService');

const CUSTOM_IMAGE =
  'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80';

const buildItemKey = ({ productId, isCustom, customization }) => {
  if (!isCustom) return `prod:${productId}`;
  const vegIds = [...(customization.vegetableIds || [])].sort().join(',');
  return `custom:${customization.baseId}:${customization.sauceId}:${customization.cheeseId}:${vegIds}`;
};

const formatHydratedCart = async (cartDoc) => {
  if (!cartDoc) {
    return {
      items: [],
      couponCode: '',
      ...computeBillBreakdown(0, ''),
    };
  }

  const hydrated = await Cart.findById(cartDoc._id)
    .populate('items.product', 'name price image category isVegetarian isAvailable')
    .populate('items.customization.base', 'name price')
    .populate('items.customization.sauce', 'name price')
    .populate('items.customization.cheese', 'name price')
    .populate('items.customization.vegetables', 'name price')
    .lean();

  const items = [];
  let subtotal = 0;

  for (const item of hydrated.items || []) {
    if (item.isCustom && item.customization?.base && item.customization?.sauce && item.customization?.cheese) {
      const vegs = (item.customization.vegetables || []).filter(Boolean);
      const unitPrice =
        item.customization.base.price +
        item.customization.sauce.price +
        item.customization.cheese.price +
        vegs.reduce((sum, v) => sum + v.price, 0);

      subtotal += unitPrice * item.quantity;
      items.push({
        _id: item._id,
        itemKey: item.itemKey,
        productId: null,
        isCustom: true,
        name: item.name,
        image: item.image || CUSTOM_IMAGE,
        category: 'Custom Creation',
        isVegetarian: true,
        price: unitPrice,
        quantity: item.quantity,
        customization: {
          base: {
            id: item.customization.base._id,
            name: item.customization.base.name,
            price: item.customization.base.price,
          },
          sauce: {
            id: item.customization.sauce._id,
            name: item.customization.sauce.name,
            price: item.customization.sauce.price,
          },
          cheese: {
            id: item.customization.cheese._id,
            name: item.customization.cheese.name,
            price: item.customization.cheese.price,
          },
          vegetables: vegs.map((v) => ({ id: v._id, name: v.name, price: v.price })),
        },
      });
    } else if (!item.isCustom && item.product) {
      const unitPrice = item.product.price;
      subtotal += unitPrice * item.quantity;
      items.push({
        _id: item._id,
        itemKey: item.itemKey,
        productId: item.product._id,
        isCustom: false,
        name: item.product.name,
        image: item.product.image,
        category: item.product.category,
        isVegetarian: item.product.isVegetarian,
        isAvailable: item.product.isAvailable,
        price: unitPrice,
        quantity: item.quantity,
        customization: null,
      });
    }
  }

  const bill = computeBillBreakdown(subtotal, hydrated.couponCode);
  return {
    items,
    ...bill,
  };
};

const getCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  return formatHydratedCart(cart);
};

const addToCart = async (userId, payload) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  if (payload.action === 'remove-coupon') {
    cart.couponCode = '';
    await cart.save();
    return formatHydratedCart(cart);
  }

  if (payload.action === 'apply-coupon') {
    const code = String(payload.couponCode || '').trim().toUpperCase();
    if (!COUPON_RULES[code]) {
      throw new AppError(`Coupon "${code}" is invalid.`, 400);
    }
    cart.couponCode = code;
    await cart.save();
    return formatHydratedCart(cart);
  }

  const quantity = payload.quantity || 1;

  if (payload.isCustom) {
    const cust = payload.customization;
    if (!cust) {
      throw new AppError('Customization options are required for custom pizzas.', 400);
    }

    const [base, sauce, cheese, vegs] = await Promise.all([
      Ingredient.findById(cust.baseId),
      Ingredient.findById(cust.sauceId),
      Ingredient.findById(cust.cheeseId),
      cust.vegetableIds?.length ? Ingredient.find({ _id: { $in: cust.vegetableIds } }) : [],
    ]);

    if (!base || base.category !== 'base' || !sauce || sauce.category !== 'sauce' || !cheese || cheese.category !== 'cheese') {
      throw new AppError('Invalid pizza customization selection.', 400);
    }

    const itemKey = buildItemKey({ isCustom: true, customization: cust });
    const existing = cart.items.find((i) => i.itemKey === itemKey);

    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + quantity);
    } else {
      cart.items.push({
        itemKey,
        product: null,
        isCustom: true,
        name: `Custom ${base.name.split(' ')[0]} Pizza`,
        image: CUSTOM_IMAGE,
        category: 'Custom Creation',
        isVegetarian: true,
        quantity,
        customization: {
          base: base._id,
          sauce: sauce._id,
          cheese: cheese._id,
          vegetables: vegs.map((v) => v._id),
        },
      });
    }
  } else {
    if (!payload.productId) {
      throw new AppError('productId is required.', 400);
    }
    const product = await Product.findById(payload.productId);
    if (!product) {
      throw new AppError('Pizza not found.', 404);
    }
    if (!product.isAvailable) {
      throw new AppError(`${product.name} is currently unavailable.`, 400);
    }

    const itemKey = buildItemKey({ productId: product._id.toString(), isCustom: false });
    const existing = cart.items.find((i) => i.itemKey === itemKey);

    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + quantity);
    } else {
      cart.items.push({
        itemKey,
        product: product._id,
        isCustom: false,
        name: product.name,
        image: product.image,
        category: product.category,
        isVegetarian: product.isVegetarian,
        quantity,
      });
    }
  }

  await cart.save();
  return formatHydratedCart(cart);
};

const updateCartItem = async (userId, itemId, quantity) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const item =
    cart.items.id(itemId) || cart.items.find((entry) => entry.itemKey === itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  if (quantity <= 0) {
    cart.items.pull(item._id);
  } else {
    item.quantity = quantity;
  }

  await cart.save();
  return formatHydratedCart(cart);
};

const removeCartItem = async (userId, itemId) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return formatHydratedCart(null);
  }

  if (itemId === 'clear') {
    cart.items = [];
    cart.couponCode = '';
    await cart.save();
    return formatHydratedCart(cart);
  }

  const item =
    cart.items.id(itemId) || cart.items.find((entry) => entry.itemKey === itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  cart.items.pull(item._id);
  await cart.save();
  return formatHydratedCart(cart);
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
};
