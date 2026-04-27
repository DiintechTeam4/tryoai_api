import { Category, SubCategory, ClothType, Tag } from '../models/storeSettings.model.js';
import { uploadToR2 } from '../utils/s3.js';

// ---- CATEGORIES ----
export const getCategories = async (req, res) => {
  try {
    const { clientId } = req.params;
    const items = await Category.find({ clientId }).sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const createCategory = async (req, res) => {
  try {
    const { clientId } = req.params;
    let data = { ...req.body };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `clients/${clientId}/categories`);
      data.imageKey = key;
      data.imageUrl = url;
    }

    const item = await Category.create({ clientId, ...data });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const updateCategory = async (req, res) => {
  try {
    const { clientId } = req.params;
    let data = { ...req.body };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `clients/${clientId}/categories`);
      data.imageKey = key;
      data.imageUrl = url;
    }

    const item = await Category.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after' });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const deleteCategory = async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    await SubCategory.deleteMany({ categoryId: req.params.id }); // cascade
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

// ---- SUB-CATEGORIES ----
export const getSubCategories = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { categoryId } = req.query;
    
    const query = { clientId };
    if (categoryId) query.categoryId = categoryId;
    
    const items = await SubCategory.find(query).populate('categoryId', 'name').sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const createSubCategory = async (req, res) => {
  try {
    const { clientId } = req.params;
    let data = { ...req.body };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `clients/${clientId}/subcategories`);
      data.imageKey = key;
      data.imageUrl = url;
    }

    const item = await SubCategory.create({ clientId, ...data });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const updateSubCategory = async (req, res) => {
  try {
    const { clientId } = req.params;
    let data = { ...req.body };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `clients/${clientId}/subcategories`);
      data.imageKey = key;
      data.imageUrl = url;
    }

    const item = await SubCategory.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after' });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const deleteSubCategory = async (req, res) => {
  try {
    await SubCategory.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

// ---- CLOTH TYPES ----
export const getClothTypes = async (req, res) => {
  try {
    const { clientId } = req.params;
    const items = await ClothType.find({ clientId }).sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const createClothType = async (req, res) => {
  try {
    const { clientId } = req.params;
    const item = await ClothType.create({ clientId, ...req.body });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const updateClothType = async (req, res) => {
  try {
    const item = await ClothType.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const deleteClothType = async (req, res) => {
  try {
    await ClothType.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

// ---- TAGS ----
export const getTags = async (req, res) => {
  try {
    const { clientId } = req.params;
    const items = await Tag.find({ clientId }).sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const createTag = async (req, res) => {
  try {
    const { clientId } = req.params;
    const item = await Tag.create({ clientId, ...req.body });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const updateTag = async (req, res) => {
  try {
    const item = await Tag.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
export const deleteTag = async (req, res) => {
  try {
    await Tag.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
