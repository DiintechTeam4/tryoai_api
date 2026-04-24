import { Dress } from '../models/product.model.js';

export const getStoreItems = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { page = 1, limit = 10, search, category, subcategory, type, stockStatus, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const query = { clientId };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (type) query.type = type;
    if (stockStatus) query.stockStatus = stockStatus;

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

export const createStoreItem = async (req, res) => {
  try {
    const { clientId } = req.params;
    const data = req.body;
    
    // Auto calculate % off if originalPrice and price are provided
    if (data.originalPrice > 0 && data.price > 0 && data.originalPrice > data.price) {
      data.discountPercent = Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100);
    } else {
      data.discountPercent = 0;
    }

    const item = await Dress.create({ clientId, ...data });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const updateStoreItem = async (req, res) => {
  try {
    const data = req.body;
    
    // Auto calculate % off if originalPrice and price are provided
    if (data.originalPrice > 0 && data.price > 0 && data.originalPrice > data.price) {
      data.discountPercent = Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100);
    } else {
      data.discountPercent = 0;
    }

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
