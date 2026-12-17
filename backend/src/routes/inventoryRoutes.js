const express = require('express');
const inventoryController = require('../controllers/inventoryController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  createIngredientSchema,
  updateInventorySchema,
} = require('../validators/adminValidators');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', inventoryController.getInventory);
router.post('/', validateBody(createIngredientSchema), inventoryController.createIngredient);
router.get('/low-stock', inventoryController.getLowStock);
router.get('/history', inventoryController.getHistory);
router.get('/notifications', inventoryController.getNotifications);
router.post('/check-alerts', inventoryController.triggerLowStockAlerts);
router.put('/:id', validateBody(updateInventorySchema), inventoryController.updateInventoryItem);

module.exports = router;
