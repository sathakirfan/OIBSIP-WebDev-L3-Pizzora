const productService = require('../services/productService');
const { sendSuccess } = require('../utils/apiResponse');

const getProducts = async (req, res, next) => {
  try {
    const result = await productService.listProducts(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Products retrieved',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

const getCustomizationOptions = async (_req, res, next) => {
  try {
    const options = await productService.getCustomizationOptions();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Customization options retrieved',
      data: options,
    });
  } catch (err) {
    return next(err);
  }
};

const getProduct = async (req, res, next) => {
  try {
    const product = await productService.getProductByIdOrSlug(req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Product retrieved',
      data: { product },
    });
  } catch (err) {
    return next(err);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Pizza created successfully',
      data: { product },
    });
  } catch (err) {
    return next(err);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Pizza updated successfully',
      data: { product },
    });
  } catch (err) {
    return next(err);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Pizza deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getProducts,
  getCustomizationOptions,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
