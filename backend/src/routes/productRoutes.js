const express = require('express');
const productController = require('../controllers/productController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  productCreateSchema,
  productUpdateSchema,
} = require('../validators/catalogueValidators');

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/customization-options', productController.getCustomizationOptions);
router.get('/:id', productController.getProduct);

router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  validateBody(productCreateSchema),
  productController.createProduct
);
router.put(
  '/:id',
  protect,
  authorizeRoles('admin'),
  validateBody(productUpdateSchema),
  productController.updateProduct
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('admin'),
  productController.deleteProduct
);

module.exports = router;
