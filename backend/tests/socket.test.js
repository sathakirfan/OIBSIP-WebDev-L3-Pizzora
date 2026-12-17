const http = require('http');
const request = require('supertest');
const { io: ClientIO } = require('socket.io-client');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { initSocketServer } = require('../src/sockets/socketServer');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
const Payment = require('../src/models/Payment');
const InventoryTransaction = require('../src/models/InventoryTransaction');

describe('Phase 9 Real-Time Socket.IO Tracking & Room Authorization', () => {
  const cust1Email = `pizzora.sock1.${Date.now()}@example.com`;
  const cust2Email = `pizzora.sock2.${Date.now()}@example.com`;
  const adminEmail = `pizzora.sockadmin.${Date.now()}@example.com`;

  let dbReady = false;
  let httpServer = null;
  let ioServer = null;
  let baseUrl = '';
  let cust1Cookie = '';
  let cust2Cookie = '';
  let adminCookie = '';
  let createdOrderId = '';

  beforeAll(async () => {
    dbReady = await connectDB();
    httpServer = http.createServer(app);
    ioServer = initSocketServer(httpServer);
    app.set('io', ioServer);
    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const addr = httpServer.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  }, 15000);

  afterAll(async () => {
    if (ioServer) {
      ioServer.close();
    }
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    if (dbReady) {
      if (createdOrderId) {
        await InventoryTransaction.deleteMany({ order: createdOrderId });
        await Payment.deleteMany({ order: createdOrderId });
        await Order.deleteMany({ _id: createdOrderId });
      }
      await User.deleteMany({ email: { $in: [cust1Email, cust2Email, adminEmail] } });
      await disconnectDB();
    }
  });

  it('rejects unauthenticated sockets, enforces room ownership, and broadcasts admin status updates to order owner only', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    await User.create([
      {
        name: 'Socket Cust 1',
        email: cust1Email,
        phone: '9876543210',
        password: 'Password123',
        role: 'customer',
        isVerified: true,
      },
      {
        name: 'Socket Cust 2',
        email: cust2Email,
        phone: '9876543211',
        password: 'Password123',
        role: 'customer',
        isVerified: true,
      },
      {
        name: 'Socket Admin',
        email: adminEmail,
        phone: '9876543212',
        password: 'AdminPassword123',
        role: 'admin',
        isVerified: true,
      },
    ]);

    const [l1, l2, la] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: cust1Email, password: 'Password123' }),
      request(app).post('/api/auth/login').send({ email: cust2Email, password: 'Password123' }),
      request(app).post('/api/admin/login').send({ email: adminEmail, password: 'AdminPassword123' }),
    ]);

    cust1Cookie = l1.headers['set-cookie'][0].split(';')[0];
    cust2Cookie = l2.headers['set-cookie'][0].split(';')[0];
    adminCookie = la.headers['set-cookie'][0].split(';')[0];

    const prod = await Product.findOne({ isAvailable: true });
    const ordRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [cust1Cookie])
      .send({
        deliveryAddress: {
          street: '11 Socket Ave',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'cod',
        items: [{ productId: prod._id.toString(), quantity: 1 }],
      });
    expect(ordRes.statusCode).toBe(201);
    createdOrderId = ordRes.body.data.order._id;

    // 1. Unauthenticated socket rejected
    await new Promise((resolve, reject) => {
      const unauthSocket = ClientIO(baseUrl, { transports: ['websocket'], reconnection: false });
      unauthSocket.on('connect', () => {
        unauthSocket.close();
        reject(new Error('Unauthenticated socket should not connect'));
      });
      unauthSocket.on('connect_error', (err) => {
        expect(err.message).toContain('Authentication required');
        unauthSocket.close();
        resolve();
      });
    });

    // 2. Connect Customer 1 & Customer 2 with cookies
    const socket1 = ClientIO(baseUrl, {
      transports: ['websocket'],
      extraHeaders: { Cookie: cust1Cookie },
      reconnection: false,
    });
    const socket2 = ClientIO(baseUrl, {
      transports: ['websocket'],
      extraHeaders: { Cookie: cust2Cookie },
      reconnection: false,
    });

    await Promise.all([
      new Promise((res) => socket1.on('connect', res)),
      new Promise((res) => socket2.on('connect', res)),
    ]);

    // Owner joins order room
    const join1 = await new Promise((res) =>
      socket1.emit('order:join', createdOrderId, res)
    );
    expect(join1.ok).toBe(true);

    // Other customer blocked from order room
    const join2 = await new Promise((res) =>
      socket2.emit('order:join', createdOrderId, res)
    );
    expect(join2.ok).toBe(false);
    expect(join2.error).toContain('Unauthorized');

    // 3. Admin updates order status -> Customer 1 receives event, Customer 2 does not
    let cust2Received = false;
    socket2.on('order:statusUpdated', () => {
      cust2Received = true;
    });

    const receivedUpdatePromise = new Promise((resolve) => {
      socket1.on('order:statusUpdated', (payload) => resolve(payload));
    });

    const statusRes = await request(app)
      .put(`/api/admin/orders/${createdOrderId}/status`)
      .set('Cookie', [adminCookie])
      .send({ status: 'In Kitchen' });
    expect(statusRes.statusCode).toBe(200);

    const eventPayload = await receivedUpdatePromise;
    expect(eventPayload.orderId).toBe(createdOrderId);
    expect(eventPayload.orderStatus).toBe('In Kitchen');

    await new Promise((r) => setTimeout(r, 150));
    expect(cust2Received).toBe(false);

    socket1.close();
    socket2.close();
  }, 30000);
});
