const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'Order Received',
  'In Kitchen',
  'Sent to Delivery',
  'Delivered',
];

const PAYMENT_STATUSES = ['Pending', 'Successful', 'Failed', 'Refunded'];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
    nameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    imageSnapshot: {
      type: String,
      default: '',
    },
    unitPriceSnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    customization: {
      base: {
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
        name: String,
        price: Number,
      },
      sauce: {
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
        name: String,
        price: Number,
      },
      cheese: {
        ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
        name: String,
        price: Number,
      },
      vegetables: [
        {
          ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
          name: String,
          price: Number,
        },
      ],
    },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(v) => v.length > 0, 'Order must contain at least one item'],
    },
    deliveryAddress: {
      street: { type: String, required: true },
      landmark: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
    },
    deliveryNotes: {
      type: String,
      trim: true,
      default: '',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    couponCode: {
      type: String,
      default: '',
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
    },
    tax: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['razorpay', 'cod'],
      default: 'razorpay',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Received',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES, required: true },
        updatedAt: { type: Date, default: Date.now },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        note: { type: String, default: '' },
      },
    ],
    inventoryDeducted: {
      type: Boolean,
      default: false,
    },
    estimatedDeliveryAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
