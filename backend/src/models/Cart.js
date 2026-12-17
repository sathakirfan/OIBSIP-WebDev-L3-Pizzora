const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    itemKey: {
      type: String,
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      default: 'Classic Pizza',
    },
    isVegetarian: {
      type: Boolean,
      default: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
    },
    customization: {
      base: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
      sauce: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
      cheese: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
      vegetables: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' }],
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Cart', cartSchema);
