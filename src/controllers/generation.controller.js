import axios from 'axios';
import { GeneratedImage, Dress, Model, UserImage } from '../models/product.model.js';
import { deductCredits } from './wallet.controller.js';
import { uploadToR2 } from '../utils/s3.js';

export const generateTryOn = async (req, res) => {
  try {
    const { productId, modelId, type, duration } = req.body; // type: 'image' or 'video'
    const userId = req.user.id;
    const clientId = req.clientId;

    // 1. Get Product and Model Details
    const product = await Dress.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    let model;
    let personImageUrl;

    // 1. Try finding in Professional Models
    model = await Model.findById(modelId);

    if (model) {
      personImageUrl = model.imageUrl;
    } else {
      // 2. If not found, check User's personal uploaded photos
      const userImg = await UserImage.findOne({ _id: modelId, userId });
      if (userImg) {
        personImageUrl = userImg.url;
      }
    }

    // If still not found, check if a direct URL was provided in the body
    if (!personImageUrl && req.body.personImageUrl) {
      personImageUrl = req.body.personImageUrl;
    }

    if (!personImageUrl) return res.status(404).json({ success: false, message: 'Model or Photo not found' });

    if (!personImageUrl) return res.status(400).json({ success: false, message: 'Person image missing' });


    if (type === 'video') {
      return res.status(400).json({ success: false, message: 'Video generation via LightX not implemented yet' });
    }

    // 3. Call LightX API
    const LIGHTX_API_KEY = process.env.LIGHTX_API_KEY;
    if (!LIGHTX_API_KEY) {
      return res.status(500).json({ success: false, message: 'LightX API Key missing in server configuration' });
    }

    const lightxRes = await axios.post('https://api.lightxeditor.com/external/api/v2/aivirtualtryon', {
      imageUrl: personImageUrl,
      styleImageUrl: product.imageUrl || product.images[0]?.url
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': LIGHTX_API_KEY
      }
    });

    if (lightxRes.data.statusCode !== 2000) {
      return res.status(400).json({ success: false, message: 'LightX API Error', details: lightxRes.data });
    }

    const { orderId, status } = lightxRes.data.body;

    // 4. Save Task to DB
    const genRecord = await GeneratedImage.create({
      userId,
      clientId,
      taskId: orderId,
      modelId: model?._id,
      dressId: product._id,
      status: status === 'active' || status === 'init' ? 'processing' : status,
      url: '', // Will be filled once completed
      key: 'pending',
      rawProviderUrl: ''
    });

    res.json({
      success: true,
      message: 'Generation started',
      data: {
        orderId,
        status: genRecord.status,
        recordId: genRecord._id
      }
    });

  } catch (err) {
    console.error('LightX Error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getGenerationStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const LIGHTX_API_KEY = process.env.LIGHTX_API_KEY;

    const statusRes = await axios.post(`https://api.lightxeditor.com/external/api/v1/order-status`, {
      orderId
    }, {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': LIGHTX_API_KEY
      }
    });

    if (statusRes.data.statusCode !== 2000) {
      return res.status(400).json({ success: false, message: 'LightX Status Error', details: statusRes.data });
    }

    const { status, output } = statusRes.data.body;
    console.log(`LightX Status for ${orderId}:`, status, "Output exists:", !!output);

    if (status === 'failed') {
      await GeneratedImage.findOneAndUpdate({ taskId: orderId }, { status: 'failed' });
      return res.json({ success: true, status: 'failed' });
    }

    // If output is present, it's done (LightX uses 'active' or 'success' with output)
    if (output || status === 'success' || status === 'completed') {
      const imageUrl = output;

      // Check if already updated
      const record = await GeneratedImage.findOne({ taskId: orderId });
      if (record && record.status === 'completed') {
        return res.json({ success: true, status: 'completed', url: record.url });
      }

      // 1. Download from LightX
      const imgRes = await axios.get(imageUrl, { responseType: 'arraybuffer' });
      const buffer = Buffer.from(imgRes.data, 'binary');

      // 2. Upload to R2
      const { key, url } = await uploadToR2({
        buffer,
        originalname: `gen-${orderId}.jpg`,
        mimetype: 'image/jpeg'
      }, `clients/${record.clientId}/generated`);

      // 3. Update DB
      record.status = 'completed';
      record.url = url;
      record.key = key;
      record.rawProviderUrl = imageUrl;
      await record.save();

      return res.json({ success: true, status: 'completed', url });
    }

    if (status === 'active' || status === 'init' || status === 'processing') {
      return res.json({ success: true, status: 'processing' });
    }

    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getUserGenerationHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const clientId = req.clientId;

    const items = await GeneratedImage.find({ userId, clientId })
      .populate('dressId', 'name imageUrl price')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
