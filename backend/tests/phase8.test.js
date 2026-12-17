const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Ingredient = require('../src/models/Ingredient');
const InventoryTransaction = require('../src/models/InventoryTransaction');
const Notification = require('../src/models/Notification');
const Order = require('../src/models/Order');
const Payment = require('../src/models/Payment');
const {
  computeRazorpaySignature,
  createRazorpayOrder,
} = require('../src/services/paymentService');
const { deductStockForOrder } = require('../src/services/inventoryService');
const { checkAndSendLowStockAlerts } = require('../src/services/stockAlertService');

describe('Phase 8 Automatic Stock Deduction & Low-Stock Email Alerts', () => {
  const customerEmail = `pizzora.p8cust.${Date.now()}@example.com`;
  const adminEmail = `pizzora.p8admin.${Date.now()}@example.com`;
  let dbReady = false;
  let customerCookie = '';
  let customerDoc = null;
  let adminDoc = null;
  let testIngredient = null;
  let createdOrder = null;

  beforeAll(async () => {
    dbReady = await connectDB();
  }, 15000);

  afterAll(async () => {
    if (dbReady) {
      if (createdOrder) {
        await InventoryTransaction.deleteMany({ order: createdOrder._id });
        await Payment.deleteMany({ order: createdOrder._id });
        await Order.deleteMany({ _id: createdOrder._id });
      }
      if (testIngredient) {
        await Notification.deleteMany({ ingredient: testIngredient._id });
        await InventoryTransaction.deleteMany({ ingredient: testIngredient._id });
        await Ingredient.deleteMany({ _id: testIngredient._id });
      }
      await User.deleteMany({ email: { $in: [customerEmail, adminEmail] } });
      await disconnectDB();
    }
  });

  it('deducts ingredient stock atomically once per paid order and sends deduplicated low-stock email alerts', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    customerDoc = await User.create({
      name: 'Phase 8 Customer',
      email: customerEmail,
      phone: '9876543210',
      password: 'Password123',
      role: 'customer',
      isVerified: true,
    });

    adminDoc = await User.create({
      name: 'Phase 8 Admin',
      email: adminEmail,
      phone: '9876543215',
      password: 'AdminPassword123',
      role: 'admin',
      isVerified: true,
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: customerEmail,
      password: 'Password123',
    });
    customerCookie = loginRes.headers['set-cookie'][0].split(';')[0];

    // Create test ingredient with stock=22, threshold=20 (will drop to 19 after order of qty 3)
    testIngredient = await Ingredient.create({
      name: 'Phase 8 Test Truffle Sauce',
      slug: `phase8-test-sauce-${Date.now()}`,
      category: 'sauce',
      price: 60,
      stock: 22,
      unit: 'ladles',
      lowStockThreshold: 20,
      isAvailable: true,
    });

    const base = await Ingredient.findOne({ category: 'base' });
    const cheese = await Ingredient.findOne({ category: 'cheese' });
    const initialBaseStock = base.stock;
    const initialCheeseStock = cheese.stock;

    // Place Razorpay custom pizza order with quantity 3
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '88 Automation Way',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'razorpay',
        items: [
          {
            isCustom: true,
            quantity: 3,
            customization: {
              baseId: base._id.toString(),
              sauceId: testIngredient._id.toString(),
              cheeseId: cheese._id.toString(),
              vegetableIds: [],
            },
          },
        ],
      });
    expect(orderRes.statusCode).toBe(201);
    createdOrder = orderRes.body.data.order;

    // Confirm order via Razorpay verification
    const mockRzpId = `order_p8_${Date.now()}`;
    await createRazorpayOrder(customerDoc, createdOrder._id, {
      orders: {
        create: jest.fn().mockResolvedValue({
          id: mockRzpId,
          amount: createdOrder.totalAmount * 100,
          currency: 'INR',
        }),
      },
    });

    const payId = `pay_p8_${Date.now()}`;
    const sig = computeRazorpaySignature(mockRzpId, payId, env.razorpayKeySecret);

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Cookie', [customerCookie])
      .send({
        orderId: createdOrder._id.toString(),
        razorpay_order_id: mockRzpId,
        razorpay_payment_id: payId,
        razorpay_signature: sig,
      });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.data.order.inventoryDeducted).toBe(true);

    // Check stocks deducted accurately
    const [updatedBase, updatedCheese, updatedTestSauce] = await Promise.all([
      Ingredient.findById(base._id),
      Ingredient.findById(cheese._id),
      Ingredient.findById(testIngredient._id),
    ]);
    expect(updatedBase.stock).toBe(initialBaseStock - 3);
    expect(updatedCheese.stock).toBe(initialCheeseStock - 3);
    expect(updatedTestSauce.stock).toBe(19);

    // Duplicate deduction call is idempotent
    const dupDeduction = await deductStockForOrder(createdOrder._id, customerDoc._id);
    expect(dupDeduction.alreadyDeducted).toBe(true);

    const afterDupSauce = await Ingredient.findById(testIngredient._id);
    expect(afterDupSauce.stock).toBe(19);

    // Restore base & cheese stock back to clean seed values
    await Ingredient.updateOne({ _id: base._id }, { $set: { stock: initialBaseStock } });
    await Ingredient.updateOne({ _id: cheese._id }, { $set: { stock: initialCheeseStock } });

    // Low-stock alert notification check & cooldown deduplication
    const firstAlert = await checkAndSendLowStockAlerts({ force: false });
    expect(firstAlert.alertedCount).toBeGreaterThanOrEqual(1);

    const notifDoc = await Notification.findOne({ ingredient: testIngredient._id });
    expect(notifDoc).not.toBeNull();
    expect(notifDoc.message).toContain('Phase 8 Test Truffle Sauce');

    // Immediate second run should skip alerted items due to cooldown
    const secondAlert = await checkAndSendLowStockAlerts({ force: false });
    expect(secondAlert.alertedCount).toBe(0);
    expect(secondAlert.skippedByCooldown).toBeGreaterThanOrEqual(1);
  }, 35000);
});
