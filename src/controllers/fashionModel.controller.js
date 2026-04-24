import FashionModel from '../models/fashionModel.model.js';
import { uploadToR2 } from '../utils/s3.js';

export const getModels = async (req, res) => {
  try {
    const { clientId } = req.params;
    const items = await FashionModel.find({ clientId }).sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const createModel = async (req, res) => {
  try {
    const { clientId } = req.params;
    const data = { ...req.body };
    
    data.measurements = {
      height: data.height ? Number(data.height) : null,
      chest: data.chest ? Number(data.chest) : null,
      waist: data.waist ? Number(data.waist) : null
    };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `models/${clientId}`);
      data.photo = { key, url };
    }

    const item = await FashionModel.create({ clientId, ...data });
    res.status(201).json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const updateModel = async (req, res) => {
  try {
    const { clientId } = req.params;
    const data = { ...req.body };
    
    data.measurements = {
      height: data.height ? Number(data.height) : null,
      chest: data.chest ? Number(data.chest) : null,
      waist: data.waist ? Number(data.waist) : null
    };

    if (req.file) {
      const { key, url } = await uploadToR2(req.file, `models/${clientId}`);
      data.photo = { key, url };
    }

    const item = await FashionModel.findByIdAndUpdate(req.params.id, data, { new: true });
    res.json({ success: true, data: item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const deleteModel = async (req, res) => {
  try {
    await FashionModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};
