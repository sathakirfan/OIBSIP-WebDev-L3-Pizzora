const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');
const Payment = require('../src/models/Payment');
const {
  computeRazorpaySignature,
  computeWebhookSignature,
  createRazorpayOrder,
} = require('../src/services/paymentService');

describe('Phase 6 Razorpay Payment & Webhook Verification', () => {
  const testEmail = `pizzora.pay.${Date.now()}@example.com`;
  let dbReady = false;
  let customerCookie = '';
  let userDoc = null;
  let order1 = null;
  let order2 = null;

  beforeAll(async () => {
    dbReady = await connectDB();
  }, 15000);

  afterAll(async () => {
    if (dbReady) {
      const orderIds = [order1?._id, order2?._id].filter(Boolean);
      if (orderIds.length) {
        await Payment.deleteMany({ order: { $in: orderIds } });
        await Order.deleteMany({ _id: { $in: orderIds } });
      }
      if (userDoc) {
        await Cart.deleteMany({ user: userDoc._id });
        await User.deleteOne({ _id: userDoc._id });
      }
      await disconnectDB();
    }
  });

  it('verifies HMAC signatures, blocks tampered signatures, handles duplicate verify calls, and processes signed webhooks idempotently', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    // Setup verified customer
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Payment Tester',
      email: testEmail,
      phone: '9876543210',
      password: 'PayPassword123',
      confirmPassword: 'PayPassword123',
    });
    expect(regRes.statusCode).toBe(201);
    customerCookie = regRes.headers['set-cookie'][0].split(';')[0];
    userDoc = await User.findOne({ email: testEmail });
    await User.updateOne({ _id: userDoc._id }, { $set: { isVerified: true } });

    const product = await Product.findOne({ isAvailable: true });

    // Create Order 1 (tested via /api/payments/verify)
    const ordRes1 = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '77 Payment Lane',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'razorpay',
        items: [{ productId: product._id.toString(), quantity: 1 }],
      });
    expect(ordRes1.statusCode).toBe(201);
    order1 = ordRes1.body.data.order;

    // Create Razorpay order using deterministic mock client
    const mockRzpId1 = `order_test_${Date.now()}_1`;
    const mockClient = {
      orders: {
        create: jest.fn().mockResolvedValue({
          id: mockRzpId1,
          amount: order1.totalAmount * 100,
          currency: 'INR',
        }),
      },
    };

    const rzpOrderData = await createRazorpayOrder(userDoc, order1._id, mockClient);
    expect(rzpOrderData.razorpayOrderId).toBe(mockRzpId1);
    expect(mockClient.orders.create).toHaveBeenCalledTimes(1);

    // Idempotent reuse when called again
    const rzpOrderDataReuse = await createRazorpayOrder(userDoc, order1._id, mockClient);
    expect(rzpOrderDataReuse.razorpayOrderId).toBe(mockRzpId1);
    expect(mockClient.orders.create).toHaveBeenCalledTimes(1);

    // 1. Reject tampered signature
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Cookie', [customerCookie])
      .send({
        orderId: order1._id.toString(),
        razorpay_order_id: mockRzpId1,
        razorpay_payment_id: 'pay_test_bad_123',
        razorpay_signature: 'a'.repeat(64),
      });
    expect(badVerify.statusCode).toBe(400);

    // 2. Accept valid HMAC SHA-256 signature
    const validPayId = `pay_test_${Date.now()}_1`;
    const validSig = computeRazorpaySignature(
      mockRzpId1,
      validPayId,
      env.razorpayKeySecret
    );

    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Cookie', [customerCookie])
      .send({
        orderId: order1._id.toString(),
        razorpay_order_id: mockRzpId1,
        razorpay_payment_id: validPayId,
        razorpay_signature: validSig,
      });
    expect(goodVerify.statusCode).toBe(200);
    expect(goodVerify.body.data.order.paymentStatus).toBe('Successful');

    // 3. Duplicate verify callback is idempotent
    const dupVerify = await request(app)
      .post('/api/payments/verify')
      .set('Cookie', [customerCookie])
      .send({
        orderId: order1._id.toString(),
        razorpay_order_id: mockRzpId1,
        razorpay_payment_id: validPayId,
        razorpay_signature: validSig,
      });
    expect(dupVerify.statusCode).toBe(200);
    expect(dupVerify.body.message).toContain('already verified');

    // 4. Webhook test on Order 2
    const ordRes2 = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '78 Webhook Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'razorpay',
        items: [{ productId: product._id.toString(), quantity: 1 }],
      });
    order2 = ordRes2.body.data.order;

    const mockRzpId2 = `order_test_${Date.now()}_2`;
    const mockClient2 = {
      orders: {
        create: jest.fn().mockResolvedValue({
          id: mockRzpId2,
          amount: order2.totalAmount * 100,
          currency: 'INR',
        }),
      },
    };
    await createRazorpayOrder(userDoc, order2._id, mockClient2);

    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_wh_${Date.now()}`,
            order_id: mockRzpId2,
          },
        },
      },
    });

    // Reject invalid webhook signature
    const badWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'b'.repeat(64))
      .send(webhookPayload);
    expect(badWebhook.statusCode).toBe(400);

    // Accept valid webhook signature & deduplicate event ID
    const validWebhookSig = computeWebhookSignature(
      Buffer.from(webhookPayload),
      env.razorpayWebhookSecret
    );
    const eventId = `evt_${Date.now()}`;

    const goodWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validWebhookSig)
      .set('x-razorpay-event-id', eventId)
      .send(webhookPayload);
    expect(goodWebhook.statusCode).toBe(200);
    expect(goodWebhook.body.data.processed).toBe(true);
    expect(goodWebhook.body.data.duplicate).toBe(false);

    const updatedOrder2 = await Order.findById(order2._id);
    expect(updatedOrder2.paymentStatus).toBe('Successful');

    const dupWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validWebhookSig)
      .set('x-razorpay-event-id', eventId)
      .send(webhookPayload);
    expect(dupWebhook.statusCode).toBe(200);
    expect(dupWebhook.body.data.duplicate).toBe(true);
  }, 30000);
});
