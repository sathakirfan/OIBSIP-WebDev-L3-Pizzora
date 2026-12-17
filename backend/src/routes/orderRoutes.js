const express = require('express');
const orderController = require('../controllers/orderController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createOrderSchema } = require('../validators/catalogueValidators');

const router = express.Router();

router.use(protect);

router.post('/', requireVerified, validateBody(createOrderSchema), orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);
router.get('/:id/track', orderController.trackOrder);

module.exports = router;
