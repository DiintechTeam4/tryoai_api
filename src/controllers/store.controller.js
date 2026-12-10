import mongoose from 'mongoose';
import { Dress } from '../models/product.model.js';
import User from '../models/user.model.js';
import Cart from '../models/cart.model.js';
import { uploadToR2 } from '../utils/s3.js';

/**
 * Builds the base Dress filter for a client, supporting cross-client ?storeUserId=<id>.
 * Strictly matches products owned by that store user (via storeUserId or userId).
 */
const buildBaseStoreQuery = async (clientId, storeUserId) => {
  if (!storeUserId) return { clientId: String(clientId) };

  if (!mongoose.Types.ObjectId.isValid(storeUserId)) {
    return null;
  }

  const storeUser = await User.findById(storeUserId).select('clientId');
  if (!storeUser) {
    return null;
  }

  const targetOwnerId = new mongoose.Types.ObjectId(storeUserId);
  return {
    clientId: storeUser.clientId,
    $or: [{ storeUserId: targetOwnerId }, { userId: targetOwnerId }],
  };
};

export const getStoreMetadata = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { storeUserId } = req.query;
    const query = await buildBaseStoreQuery(clientId, storeUserId);
    if (!query) {
      return res.json({ success: true, data: { categories: [], subcategories: [], types: [] } });
    }
    
    const categories = await Dress.distinct('category', query);
    const subcategories = await Dress.distinct('subcategory', query);
    const types = await Dress.distinct('type', query);

    res.json({
      success: true,
      data: {
        categories: categories.filter(Boolean),
        subcategories: subcategories.filter(Boolean),
        types: types.filter(Boolean)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStoreItems = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { page = 1, limit = 10, search, category, subcategory, type, stockStatus, isNewArrival, minPrice, maxPrice, storeUserId, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const query = await buildBaseStoreQuery(clientId, storeUserId);
    if (!query) {
      return res.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: 0
        }
      });
    }

    if (search) {
      const searchOr = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchOr }];
        delete query.$or;
      } else {
        query.$or = searchOr;
      }
    }
    
    if (category && category !== "") query.category = category;
    if (subcategory && subcategory !== "") query.subcategory = subcategory;
    if (type && type !== "") query.type = type;
    if (stockStatus) query.stockStatus = stockStatus;
    if (isNewArrival === 'true' || isNewArrival === true) query.isNewArrival = true;
    else if (isNewArrival === 'false' || isNewArrival === false) query.isNewArrival = false;

    if ((minPrice !== undefined && minPrice !== "") || (maxPrice !== undefined && maxPrice !== "")) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== "") query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") query.price.$lte = Number(maxPrice);
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const items = await Dress.find(query)
      .populate('tags', 'name')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Dress.countDocuments(query);

    res.json({ 
      success: true, 
      data: items, 
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getStoreItemById = async (req, res) => {
  try {
    const item = await Dress.findById(req.params.id).populate('tags', 'name');
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const createStoreItem = async (req, res) => {
  try {
    const { clientId } = req.params;
    const data = { ...req.body };
    
    // Parse JSON strings from FormData
    if (data.sizes) data.sizes = JSON.parse(data.sizes);
    if (data.tags) data.tags = JSON.parse(data.tags);
    if (data.existingImages) {
      data.images = JSON.parse(data.existingImages);
      delete data.existingImages;
    } else {
      data.images = [];
    }

    // Auto calculate % off
    data.originalPrice = Number(data.originalPrice) || 0;
    data.price = Number(data.price) || 0;
    if (data.originalPrice > 0 && data.price > 0 && data.originalPrice > data.price) {
      data.discountPercent = Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100);
    } else {
      data.discountPercent = 0;
    }

    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => uploadToR2(file, `store/${clientId}`));
      const uploadedImages = await Promise.all(uploadPromises);
      data.images.push(...uploadedImages);
    }

    for (const field of ['storeUserId', 'userId']) {
      if (data[field] === '' || data[field] === 'null' || data[field] === 'undefined') {
        delete data[field];
      }
    }
    if (data.storeUserId && !data.userId) data.userId = data.storeUserId;
    if (data.userId && !data.storeUserId) data.storeUserId = data.userId;

    const item = await Dress.create({ clientId, ...data });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const updateStoreItem = async (req, res) => {
  try {
    const { clientId } = req.params;
    const data = { ...req.body };
    
    // Parse JSON strings from FormData
    if (data.sizes) data.sizes = JSON.parse(data.sizes);
    if (data.tags) data.tags = JSON.parse(data.tags);
    if (data.existingImages) {
      data.images = JSON.parse(data.existingImages);
      delete data.existingImages;
    } else {
      data.images = [];
    }

    // Auto calculate % off
    data.originalPrice = Number(data.originalPrice) || 0;
    data.price = Number(data.price) || 0;
    if (data.originalPrice > 0 && data.price > 0 && data.originalPrice > data.price) {
      data.discountPercent = Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100);
    } else {
      data.discountPercent = 0;
    }

    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => uploadToR2(file, `store/${clientId}`));
      const uploadedImages = await Promise.all(uploadPromises);
      data.images.push(...uploadedImages);
    }

    for (const field of ['storeUserId', 'userId']) {
      if (data[field] === '' || data[field] === 'null' || data[field] === 'undefined') {
        delete data[field];
      }
    }
    if (data.storeUserId && !data.userId) data.userId = data.storeUserId;
    if (data.userId && !data.storeUserId) data.storeUserId = data.userId;

    const item = await Dress.findByIdAndUpdate(req.params.id, data, { new: true });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const deleteStoreItem = async (req, res) => {
  try {
    await Dress.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

// --- CART METHODS ---
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    res.json({ success: true, cart: cart ? cart.items : [] });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const addToCart = async (req, res) => {
  try {
    const { productId, size, quantity = 1 } = req.body;
    const { clientId } = req.params;

    let cart = await Cart.findOne({ user: req.user.id });
    
    if (!cart) {
      cart = new Cart({ user: req.user.id, clientId, items: [] });
    }

    // Check if item already exists in cart with same product AND same size
    const existingIndex = cart.items.findIndex(item => 
      item.product.toString() === productId && item.size === size
    );

    if (existingIndex > -1) {
      cart.items[existingIndex].quantity += Number(quantity);
    } else {
      cart.items.push({ product: productId, size, quantity: Number(quantity) });
    }
    
    await cart.save();
    res.json({ success: true, message: 'Added to cart' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params; // cart item sub-document ID
    const cart = await Cart.findOne({ user: req.user.id });
    
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    
    cart.items = cart.items.filter(item => item._id.toString() !== itemId);
    await cart.save();
    
    res.json({ success: true, message: 'Removed from cart' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
