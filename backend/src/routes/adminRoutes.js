const express = require('express');
const rateLimit = require('express-rate-limit');
const adminController = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { loginSchema } = require('../validators/authValidators');
const { updateOrderStatusSchema } = require('../validators/adminValidators');

const router = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many admin login attempts. Please try again later.',
  },
});

router.post('/login', adminLoginLimiter, validateBody(loginSchema), adminController.adminLogin);

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/orders', adminController.getOrders);
router.put(
  '/orders/:id/status',
  validateBody(updateOrderStatusSchema),
  adminController.updateOrderStatus
);
router.get('/customers', adminController.getCustomers);

module.exports = router;
