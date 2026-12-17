const express = require('express');
const cartController = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  addToCartSchema,
  updateCartItemSchema,
} = require('../validators/catalogueValidators');

const router = express.Router();

router.use(protect);

router.get('/', cartController.getCart);
router.post('/', validateBody(addToCartSchema), cartController.addToCart);
router.put('/:itemId', validateBody(updateCartItemSchema), cartController.updateCartItem);
router.delete('/:itemId', cartController.removeCartItem);

module.exports = router;
