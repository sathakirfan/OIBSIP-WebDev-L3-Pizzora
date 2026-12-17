const inventoryService = require('../services/inventoryService');
const stockAlertService = require('../services/stockAlertService');
const { sendSuccess } = require('../utils/apiResponse');

const getInventory = async (req, res, next) => {
  try {
    const items = await inventoryService.listInventory(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Inventory retrieved',
      data: { items },
    });
  } catch (err) {
    return next(err);
  }
};

const createIngredient = async (req, res, next) => {
  try {
    const item = await inventoryService.createIngredient(req.body, req.user._id);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Ingredient created successfully',
      data: { item },
    });
  } catch (err) {
    return next(err);
  }
};

const updateInventoryItem = async (req, res, next) => {
  try {
    const item = await inventoryService.updateIngredientStock(
      req.params.id,
      req.body,
      req.user._id
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Inventory updated successfully',
      data: { item },
    });
  } catch (err) {
    return next(err);
  }
};

const getLowStock = async (_req, res, next) => {
  try {
    const items = await inventoryService.getLowStockIngredients();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Low-stock ingredients retrieved',
      data: { items },
    });
  } catch (err) {
    return next(err);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const history = await inventoryService.getInventoryHistory(req.query.limit);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Inventory history retrieved',
      data: { history },
    });
  } catch (err) {
    return next(err);
  }
};

const triggerLowStockAlerts = async (req, res, next) => {
  try {
    const force = req.body?.force === true;
    const result = await stockAlertService.checkAndSendLowStockAlerts({ force });
    return sendSuccess(res, {
      statusCode: 200,
      message:
        result.alertedCount > 0
          ? `Low-stock notification processed for ${result.alertedCount} ingredient(s).`
          : 'No new low-stock alerts required.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await stockAlertService.getNotificationHistory(
      req.query.limit
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Stock notification history retrieved',
      data: { notifications },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getInventory,
  createIngredient,
  updateInventoryItem,
  getLowStock,
  getHistory,
  triggerLowStockAlerts,
  getNotifications,
};
