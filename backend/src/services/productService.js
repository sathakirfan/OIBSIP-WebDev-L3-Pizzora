const mongoose = require('mongoose');
const Product = require('../models/Product');
const Ingredient = require('../models/Ingredient');
const AppError = require('../utils/appError');

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const listProducts = async (query = {}) => {
  const {
    category,
    search,
    vegetarian,
    bestSeller,
    popular,
    available,
    sort = 'featured',
    page = 1,
    limit = 24,
  } = query;

  const filter = {};

  if (category && category !== 'All') {
    filter.category = category;
  }
  if (vegetarian === 'true') {
    filter.isVegetarian = true;
  }
  if (bestSeller === 'true') {
    filter.isBestSeller = true;
  }
  if (popular === 'true') {
    filter.isPopular = true;
  }
  if (available === 'true') {
    filter.isAvailable = true;
  }
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { description: regex }, { tags: regex }, { category: regex }];
  }

  let sortOption = { isPopular: -1, isBestSeller: -1, createdAt: 1 };
  if (sort === 'price-asc') sortOption = { price: 1 };
  if (sort === 'price-desc') sortOption = { price: -1 };
  if (sort === 'rating-desc') sortOption = { rating: -1, reviewCount: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOption).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

const getProductByIdOrSlug = async (idOrSlug) => {
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).toLowerCase() };

  const product = await Product.findOne(query).lean();
  if (!product) {
    throw new AppError('Pizza not found.', 404);
  }
  return product;
};

const getCustomizationOptions = async () => {
  const ingredients = await Ingredient.find({ isAvailable: true, stock: { $gt: 0 } })
    .sort({ price: 1 })
    .lean();

  return {
    bases: ingredients.filter((i) => i.category === 'base'),
    sauces: ingredients.filter((i) => i.category === 'sauce'),
    cheeses: ingredients.filter((i) => i.category === 'cheese'),
    vegetables: ingredients.filter((i) => i.category === 'vegetable'),
  };
};

const createProduct = async (payload) => {
  const baseSlug = slugify(payload.name);
  const existing = await Product.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  return Product.create({
    ...payload,
    slug,
  });
};

const updateProduct = async (id, payload) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product ID.', 400);
  }
  const updated = await Product.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw new AppError('Pizza not found.', 404);
  }
  return updated;
};

const deleteProduct = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product ID.', 400);
  }
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Pizza not found.', 404);
  }
  return deleted;
};

module.exports = {
  listProducts,
  getProductByIdOrSlug,
  getCustomizationOptions,
  createProduct,
  updateProduct,
  deleteProduct,
};
