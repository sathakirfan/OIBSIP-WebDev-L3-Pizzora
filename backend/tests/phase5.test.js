const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Ingredient = require('../src/models/Ingredient');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');
const Payment = require('../src/models/Payment');

describe('Phase 5 Products, Cart & Orders API', () => {
  const testEmail = `pizzora.order.${Date.now()}@example.com`;
  const otherEmail = `pizzora.other.${Date.now()}@example.com`;
  let dbReady = false;
  let customerCookie = '';
  let otherCookie = '';
  let customerId = '';
  let createdOrderId = '';

  beforeAll(async () => {
    dbReady = await connectDB();
  }, 15000);

  afterAll(async () => {
    if (dbReady) {
      if (createdOrderId) {
        await Payment.deleteMany({ order: createdOrderId });
        await Order.deleteMany({ _id: createdOrderId });
      }
      const users = await User.find({ email: { $in: [testEmail, otherEmail] } });
      const userIds = users.map((u) => u._id);
      await Cart.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
      await disconnectDB();
    }
  });

  it('GET /api/products & /api/products/customization-options return seeded MongoDB data', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    const prodRes = await request(app).get('/api/products?category=Classic%20Pizza');
    expect(prodRes.statusCode).toBe(200);
    expect(prodRes.body.data.products.length).toBeGreaterThanOrEqual(2);

    const optRes = await request(app).get('/api/products/customization-options');
    expect(optRes.statusCode).toBe(200);
    expect(optRes.body.data.bases.length).toBeGreaterThanOrEqual(5);
    expect(optRes.body.data.sauces.length).toBeGreaterThanOrEqual(5);
    expect(optRes.body.data.cheeses.length).toBeGreaterThanOrEqual(1);
    expect(optRes.body.data.vegetables.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces verification, persists cart, computes authoritative server order totals, and protects order ownership', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    // Register primary customer (unverified initially)
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Order Tester',
      email: testEmail,
      phone: '9876543210',
      password: 'OrderPass123',
      confirmPassword: 'OrderPass123',
    });
    expect(regRes.statusCode).toBe(201);
    customerId = regRes.body.data.user._id;
    customerCookie = regRes.headers['set-cookie'][0].split(';')[0];

    // Register second customer to test ownership authorization
    const otherReg = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: otherEmail,
      phone: '9876543211',
      password: 'OrderPass123',
      confirmPassword: 'OrderPass123',
    });
    otherCookie = otherReg.headers['set-cookie'][0].split(';')[0];

    const product = await Product.findOne({ isAvailable: true });
    const [base, sauce, cheese, veg] = await Promise.all([
      Ingredient.findOne({ category: 'base' }),
      Ingredient.findOne({ category: 'sauce' }),
      Ingredient.findOne({ category: 'cheese' }),
      Ingredient.findOne({ category: 'vegetable' }),
    ]);

    // Unverified user blocked from creating an order
    const unverifiedOrderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '100 Oven Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'cod',
        items: [{ productId: product._id.toString(), quantity: 1 }],
      });
    expect(unverifiedOrderRes.statusCode).toBe(403);

    // Mark customer verified
    await User.updateOne({ _id: customerId }, { $set: { isVerified: true } });

    // Add standard pizza + custom pizza to Cart
    const addProdCart = await request(app)
      .post('/api/cart')
      .set('Cookie', [customerCookie])
      .send({ productId: product._id.toString(), quantity: 1 });
    expect(addProdCart.statusCode).toBe(200);
    expect(addProdCart.body.data.cart.items).toHaveLength(1);

    const addCustomCart = await request(app)
      .post('/api/cart')
      .set('Cookie', [customerCookie])
      .send({
        isCustom: true,
        quantity: 1,
        customization: {
          baseId: base._id.toString(),
          sauceId: sauce._id.toString(),
          cheeseId: cheese._id.toString(),
          vegetableIds: [veg._id.toString()],
        },
      });
    expect(addCustomCart.statusCode).toBe(200);
    expect(addCustomCart.body.data.cart.items).toHaveLength(2);

    const expectedCustomUnitPrice = base.price + sauce.price + cheese.price + veg.price;
    const expectedSubtotal = product.price + expectedCustomUnitPrice;
    expect(addCustomCart.body.data.cart.subtotal).toBe(expectedSubtotal);

    // Create COD order from cart (server calculates totals)
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '100 Oven Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'cod',
      });

    expect(orderRes.statusCode).toBe(201);
    const createdOrder = orderRes.body.data.order;
    createdOrderId = createdOrder._id;
    expect(createdOrder.subtotal).toBe(expectedSubtotal);
    expect(createdOrder.orderStatus).toBe('Order Received');
    expect(createdOrder.items).toHaveLength(2);

    // Verify cart was cleared for COD order
    const cartAfterOrder = await request(app)
      .get('/api/cart')
      .set('Cookie', [customerCookie]);
    expect(cartAfterOrder.body.data.cart.items).toHaveLength(0);

    // Verify owner can track order, while another customer gets 403
    const trackOwner = await request(app)
      .get(`/api/orders/${createdOrderId}/track`)
      .set('Cookie', [customerCookie]);
    expect(trackOwner.statusCode).toBe(200);
    expect(trackOwner.body.data.tracking.orderNumber).toBe(createdOrder.orderNumber);

    const trackOther = await request(app)
      .get(`/api/orders/${createdOrderId}/track`)
      .set('Cookie', [otherCookie]);
    expect(trackOther.statusCode).toBe(403);
  }, 30000);
});
