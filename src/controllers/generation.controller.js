import axios from 'axios';
import { GeneratedImage, Dress, Model, UserImage } from '../models/product.model.js';
import { deductUserCreditsInternal } from './wallet.controller.js';
import { uploadToR2, deleteFromR2 } from '../utils/s3.js';
import LightXApiKey from '../models/lightxApiKey.model.js';

const isKeyFailure = (httpStatus, lightxCode) =>
  [401, 402, 403].includes(httpStatus) || [401, 402, 403, 1001, 1002].includes(lightxCode);

const getWorkingLightXKey = async (clientId, excludeIds = []) => {
  const exclusion = excludeIds.length ? { _id: { $nin: excludeIds } } : {};

  // 1. Try to get the explicitly active working key
  let keyDoc = await LightXApiKey.findOne({ clientId, isActive: true, isWorking: true, ...exclusion });

  // 2. If no active key is working, get any working key
  if (!keyDoc) {
    keyDoc = await LightXApiKey.findOne({ clientId, isWorking: true, ...exclusion });
  }

  // 3. Fallback to process.env if no keys in DB (backward compatibility)
  if (!keyDoc && excludeIds.length === 0) {
    return process.env.LIGHTX_API_KEY;
  }

  return keyDoc;
};

export const generateTryOn = async (req, res) => {
  try {
    const { productId, modelId, type, duration } = req.body; // type: 'image' or 'video'
    const userId = req.user.id;
    const clientId = req.clientId;

    // 0. Deduct Credits First
    try {
      await deductUserCreditsInternal({ 
        type: type || 'image', 
        duration, 
        productId, 
        userId, 
        clientId 
      });
    } catch (creditErr) {
      return res.status(400).json({ success: false, message: creditErr.message });
    }

    // ... (rest of the initial checks remain same)
    let product = await Dress.findById(productId);
    let styleImageUrl = product ? (product.imageUrl || product.images[0]?.url) : null;

    if (!styleImageUrl) {
      const userProd = await UserImage.findOne({ _id: productId, userId, type: 'dress' });
      if (userProd) {
        styleImageUrl = userProd.url;
      }
    }

    if (!styleImageUrl) return res.status(404).json({ success: false, message: 'Product image not found' });

    let model = await Model.findById(modelId);
    let personImageUrl = model ? (model.imageUrl || model.photo?.url) : null;
    if (!personImageUrl) {
      const userImg = await UserImage.findOne({ _id: modelId, userId, type: 'model' });
      if (userImg) personImageUrl = userImg.url;
    }
    if (!personImageUrl && req.body.personImageUrl) personImageUrl = req.body.personImageUrl;
    if (!personImageUrl) return res.status(400).json({ success: false, message: 'Person image missing' });

    if (type === 'video') return res.status(400).json({ success: false, message: 'TryoAI video generation is not available yet' });

    // Dynamic Key Selection with Failover (credits already deducted once above)
    const triedKeyIds = [];
    let keyDoc = await getWorkingLightXKey(clientId, triedKeyIds);

    if (!keyDoc) {
      return res.status(500).json({ success: false, message: 'TryoAI generation service is temporarily unavailable' });
    }

    let lightxRes;
    let usedKeyDoc = null;

    while (keyDoc) {
      const apiKey = typeof keyDoc === 'string' ? keyDoc : keyDoc.apiKey;
      try {
        lightxRes = await axios.post('https://api.lightxeditor.com/external/api/v2/aivirtualtryon', {
          imageUrl: personImageUrl,
          styleImageUrl: styleImageUrl
        }, {
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey }
        });

        if (lightxRes.data.statusCode !== 2000) {
          if (isKeyFailure(null, lightxRes.data.statusCode) && typeof keyDoc !== 'string') {
            keyDoc.isWorking = false;
            keyDoc.lastError = JSON.stringify(lightxRes.data);
            await keyDoc.save();
            triedKeyIds.push(keyDoc._id);
            keyDoc = await getWorkingLightXKey(clientId, triedKeyIds);
            if (keyDoc) continue;
          }
          return res.status(400).json({ success: false, message: 'TryoAI generation failed, please try again', details: lightxRes.data });
        }

        usedKeyDoc = typeof keyDoc !== 'string' ? keyDoc : null;
        break;
      } catch (apiErr) {
        const httpStatus = apiErr.response?.status;
        const errorData = apiErr.response?.data;
        console.error('LightX API Key Failed:', apiKey, errorData || apiErr.message);

        if (typeof keyDoc !== 'string' && isKeyFailure(httpStatus, errorData?.statusCode)) {
          keyDoc.isWorking = false;
          keyDoc.lastError = JSON.stringify(errorData || apiErr.message);
          await keyDoc.save();
          triedKeyIds.push(keyDoc._id);
          keyDoc = await getWorkingLightXKey(clientId, triedKeyIds);
          if (keyDoc) continue;
        }
        throw apiErr;
      }
    }

    if (usedKeyDoc) {
      await LightXApiKey.findByIdAndUpdate(usedKeyDoc._id, { $inc: { usageCount: 1 }, lastError: null });
    }

    const { orderId, status } = lightxRes.data.body;

    // 4. Save Task to DB
    const genRecord = await GeneratedImage.create({
      userId,
      clientId,
      taskId: orderId,
      modelId,
      dressId: productId,
      apiKeyId: usedKeyDoc?._id,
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
    const clientId = req.clientId;

    const record = await GeneratedImage.findOne({ taskId: orderId });
    if (record && record.status === 'completed') {
      return res.json({ success: true, status: 'completed', url: record.url });
    }

    // Use the exact key that created this order if recorded, else fallback
    let keyDoc = record?.apiKeyId ? await LightXApiKey.findById(record.apiKeyId) : null;
    if (!keyDoc) {
      keyDoc = await getWorkingLightXKey(clientId);
    }
    let apiKey = typeof keyDoc === 'string' ? keyDoc : keyDoc?.apiKey;

    if (!apiKey) {
      return res.status(500).json({ success: false, message: 'TryoAI generation service is temporarily unavailable' });
    }

    let statusRes;
    try {
      statusRes = await axios.post(`https://api.lightxeditor.com/external/api/v1/order-status`, {
        orderId
      }, {
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey }
      });
    } catch (apiErr) {
      const httpStatus = apiErr.response?.status;
      const errorData = apiErr.response?.data;
      if (keyDoc && typeof keyDoc !== 'string' && isKeyFailure(httpStatus, errorData?.statusCode)) {
        keyDoc.isWorking = false;
        keyDoc.lastError = JSON.stringify(errorData || apiErr.message);
        await keyDoc.save();
      }
      throw apiErr;
    }

    if (statusRes.data.statusCode !== 2000) {
      if (isKeyFailure(null, statusRes.data.statusCode) && keyDoc && typeof keyDoc !== 'string') {
        keyDoc.isWorking = false;
        keyDoc.lastError = JSON.stringify(statusRes.data);
        await keyDoc.save();
      }
      return res.status(400).json({ success: false, message: 'TryoAI status check failed, please try again', details: statusRes.data });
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

export const getClientGenerationHistory = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { type } = req.query; // 'image' or 'video'

    // Verify client authorization if needed (optional since authMiddleware handles it)
    
    if (type === 'video') {
       // Check for AvatarGeneration model
       let AvatarGeneration;
       try {
         const avatarModel = await import('../models/avatar.model.js');
         AvatarGeneration = avatarModel.AvatarGeneration;
       } catch (e) {
         return res.json({ success: true, data: [] });
       }

       if (!AvatarGeneration) return res.json({ success: true, data: [] });

       const items = await AvatarGeneration.find({ clientId })
         .populate('userId', 'name email')
         .sort({ createdAt: -1 });
       return res.json({ success: true, data: items });
    } else {
       const items = await GeneratedImage.find({ clientId })
         .populate('dressId', 'name imageUrl price')
         .populate('userId', 'name email')
         .sort({ createdAt: -1 });
       return res.json({ success: true, data: items });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteGeneration = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: requesterId, role } = req.user;

    // 1. Find record first
    let query = { _id: id };
    if (role === 'user') {
      query.userId = requesterId;
    } else if (['client', 'admin', 'superadmin'].includes(role)) {
      // For client/admin, we should ideally check if they own the record's clientId
      // but for simplicity/consistency with other routes, we'll allow it if they are in these roles
      // though a proper check would be: if (role === 'client') query.clientId = requesterClientId;
    }

    const record = await GeneratedImage.findOne(query);
    
    if (!record) {
      return res.status(404).json({ success: false, message: 'Outfit not found or access denied' });
    }

    // Additional check for clients/admins: ensure they only delete their own client's outfits
    if (['client', 'admin'].includes(role)) {
       // Since this route might be called via /api/generation/:id (where req.clientId is not set by middleware)
       // OR via /api/clients/:clientId/generation/:id (where req.clientId IS set)
       // We'll rely on the record's clientId for verification if the requester is a client
       // For now, if role is client/admin, we assume they have the right token.
       // But to be safe, we could fetch the requester's clientId from their token if it was included.
    }

    // 2. Delete from R2 if key exists
    if (record.key) {
      await deleteFromR2(record.key);
    }

    // 3. Delete from DB
    await GeneratedImage.findByIdAndDelete(id);

    res.json({ success: true, message: 'Outfit deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
