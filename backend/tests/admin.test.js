const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Ingredient = require('../src/models/Ingredient');
const InventoryTransaction = require('../src/models/InventoryTransaction');
const Order = require('../src/models/Order');
const Payment = require('../src/models/Payment');

describe('Phase 7 Admin Dashboard, Products, Inventory & Orders API', () => {
  const adminEmail = `pizzora.admin.${Date.now()}@example.com`;
  const customerEmail = `pizzora.cust.${Date.now()}@example.com`;
  let dbReady = false;
  let adminCookie = '';
  let customerCookie = '';
  let adminUser = null;
  let customerUser = null;
  let createdProductId = '';
  let createdIngredientId = '';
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
      if (createdProductId) {
        await Product.deleteMany({ _id: createdProductId });
      }
      if (createdIngredientId) {
        await InventoryTransaction.deleteMany({ ingredient: createdIngredientId });
        await Ingredient.deleteMany({ _id: createdIngredientId });
      }
      await User.deleteMany({ email: { $in: [adminEmail, customerEmail] } });
      await disconnectDB();
    }
  });

  it('blocks customer access to admin routes, allows admin login, and manages products, inventory, and order status transitions', async () => {
    if (!dbReady) throw new Error('MongoDB connection required');

    // Create customer & admin users
    customerUser = await User.create({
      name: 'Regular Customer',
      email: customerEmail,
      phone: '9876543210',
      password: 'Password123',
      role: 'customer',
      isVerified: true,
    });

    adminUser = await User.create({
      name: 'Test Admin',
      email: adminEmail,
      phone: '9876543212',
      password: 'AdminPassword123',
      role: 'admin',
      isVerified: true,
    });

    // Customer login & blocked from admin portal
    const custLogin = await request(app).post('/api/auth/login').send({
      email: customerEmail,
      password: 'Password123',
    });
    customerCookie = custLogin.headers['set-cookie'][0].split(';')[0];

    const custToAdminLogin = await request(app).post('/api/admin/login').send({
      email: customerEmail,
      password: 'Password123',
    });
    expect(custToAdminLogin.statusCode).toBe(403);

    const custDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [customerCookie]);
    expect(custDash.statusCode).toBe(403);

    const custInv = await request(app)
      .get('/api/inventory')
      .set('Cookie', [customerCookie]);
    expect(custInv.statusCode).toBe(403);

    // Admin login
    const adminLogin = await request(app).post('/api/admin/login').send({
      email: adminEmail,
      password: 'AdminPassword123',
    });
    expect(adminLogin.statusCode).toBe(200);
    expect(adminLogin.body.data.user.role).toBe('admin');
    adminCookie = adminLogin.headers['set-cookie'][0].split(';')[0];

    // Product CRUD
    const createProd = await request(app)
      .post('/api/products')
      .set('Cookie', [adminCookie])
      .send({
        name: 'Admin Test Truffle Pie',
        category: 'Premium Pizza',
        description: 'Created during admin integration test verification.',
        price: 549,
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
        isVegetarian: true,
        isBestSeller: true,
      });
    expect(createProd.statusCode).toBe(201);
    createdProductId = createProd.body.data.product._id;

    const updateProd = await request(app)
      .put(`/api/products/${createdProductId}`)
      .set('Cookie', [adminCookie])
      .send({ price: 599, isAvailable: false });
    expect(updateProd.statusCode).toBe(200);
    expect(updateProd.body.data.product.price).toBe(599);
    expect(updateProd.body.data.product.isAvailable).toBe(false);

    // Inventory CRUD + negative stock prevention
    const createIng = await request(app)
      .post('/api/inventory')
      .set('Cookie', [adminCookie])
      .send({
        name: 'Test Heirloom Artichoke',
        category: 'vegetable',
        price: 50,
        stock: 15,
        lowStockThreshold: 20,
      });
    expect(createIng.statusCode).toBe(201);
    createdIngredientId = createIng.body.data.item._id;

    const negStock = await request(app)
      .put(`/api/inventory/${createdIngredientId}`)
      .set('Cookie', [adminCookie])
      .send({ mode: 'reduce', quantity: 20 });
    expect(negStock.statusCode).toBe(400);

    const addStock = await request(app)
      .put(`/api/inventory/${createdIngredientId}`)
      .set('Cookie', [adminCookie])
      .send({ mode: 'add', quantity: 10, reason: 'Supplier restock' });
    expect(addStock.statusCode).toBe(200);
    expect(addStock.body.data.item.stock).toBe(25);

    const lowStockRes = await request(app)
      .get('/api/inventory/low-stock')
      .set('Cookie', [adminCookie]);
    expect(lowStockRes.statusCode).toBe(200);

    const historyRes = await request(app)
      .get('/api/inventory/history?limit=10')
      .set('Cookie', [adminCookie]);
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.body.data.history.length).toBeGreaterThan(0);

    // Order management & valid/invalid transitions
    const existingProd = await Product.findOne({ isAvailable: true });
    const ordRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [customerCookie])
      .send({
        deliveryAddress: {
          street: '55 Admin Verify Blvd',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
        },
        paymentMethod: 'cod',
        items: [{ productId: existingProd._id.toString(), quantity: 1 }],
      });
    expect(ordRes.statusCode).toBe(201);
    createdOrderId = ordRes.body.data.order._id;

    // Invalid jump: Order Received -> Delivered
    const invalidJump = await request(app)
      .put(`/api/admin/orders/${createdOrderId}/status`)
      .set('Cookie', [adminCookie])
      .send({ status: 'Delivered' });
    expect(invalidJump.statusCode).toBe(400);

    // Valid transition: Order Received -> In Kitchen
    const step1 = await request(app)
      .put(`/api/admin/orders/${createdOrderId}/status`)
      .set('Cookie', [adminCookie])
      .send({ status: 'In Kitchen' });
    expect(step1.statusCode).toBe(200);
    expect(step1.body.data.order.orderStatus).toBe('In Kitchen');

    // Admin dashboard metrics
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [adminCookie]);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.data.metrics.totalOrders).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(dashRes.body.data.salesByDay)).toBe(true);

    // Delete test product
    const delProd = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Cookie', [adminCookie]);
    expect(delProd.statusCode).toBe(200);
    createdProductId = '';
  }, 30000);
});
