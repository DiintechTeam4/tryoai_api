import LightXApiKey from '../models/lightxApiKey.model.js';

export const createLightXApiKey = async (req, res) => {
  try {
    const { keyName, apiKey, isActive } = req.body;
    const clientId = req.clientId || req.params.clientId;

    if (!clientId) {
      return res.status(400).json({ success: false, message: 'ClientId is required' });
    }

    // If this is the first key or explicitly set to active, deactivate others
    if (isActive) {
      await LightXApiKey.updateMany({ clientId }, { isActive: false });
    }

    const newKey = await LightXApiKey.create({
      clientId,
      keyName,
      apiKey,
      isActive: isActive !== undefined ? isActive : true
    });

    res.status(201).json({ success: true, data: newKey });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllLightXApiKeys = async (req, res) => {
  try {
    const clientId = req.clientId || req.params.clientId;
    const keys = await LightXApiKey.find({ clientId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: keys });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateLightXApiKey = async (req, res) => {
  try {
    const { id } = req.params;
    const { keyName, apiKey, isActive, isWorking } = req.body;
    const clientId = req.clientId || req.params.clientId;

    if (isActive) {
      await LightXApiKey.updateMany({ clientId, _id: { $ne: id } }, { isActive: false });
    }

    const updatePayload = {
      keyName,
      apiKey,
      isActive,
      isWorking: isWorking !== undefined ? isWorking : true,
    };
    if (updatePayload.isWorking) {
      updatePayload.lastError = null;
    }

    const updatedKey = await LightXApiKey.findByIdAndUpdate(
      id,
      updatePayload,
      { new: true }
    );

    res.status(200).json({ success: true, data: updatedKey });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteLightXApiKey = async (req, res) => {
  try {
    const { id } = req.params;
    await LightXApiKey.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'API Key deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleKeyStatus = async (req, res) => {
    try {
      const { id } = req.params;
      const { clientId } = req;
      
      const key = await LightXApiKey.findById(id);
      if (!key) return res.status(404).json({ success: false, message: "Key not found" });

      // If we are activating this key, deactivate others and reset working status
      if (!key.isActive) {
        await LightXApiKey.updateMany({ clientId }, { isActive: false });
        key.isWorking = true;
        key.lastError = null;
      }

      key.isActive = !key.isActive;
      await key.save();

      res.json({ success: true, data: key });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
};
