import CancellationReason from '../models/cancellationReason.model.js';

export const createCancellationReason = async (req, res) => {
  try {
    const { reason, isActive } = req.body;
    const clientId = req.clientId || req.params.clientId;

    if (!clientId) {
      return res.status(400).json({ success: false, message: 'ClientId is required' });
    }

    const newReason = await CancellationReason.create({
      clientId,
      reason,
      isActive: isActive !== undefined ? isActive : true
    });

    res.status(201).json({ success: true, data: newReason });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllCancellationReasons = async (req, res) => {
  try {
    const clientId = req.clientId || req.params.clientId;
    if (!clientId) {
      return res.status(400).json({ success: false, message: 'ClientId is required' });
    }

    const reasons = await CancellationReason.find({ clientId });
    res.status(200).json({ success: true, data: reasons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCancellationReason = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, isActive } = req.body;

    const updatedReason = await CancellationReason.findByIdAndUpdate(
      id,
      { reason, isActive },
      { new: true }
    );

    if (!updatedReason) {
      return res.status(404).json({ success: false, message: 'Reason not found' });
    }

    res.status(200).json({ success: true, data: updatedReason });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCancellationReason = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedReason = await CancellationReason.findByIdAndDelete(id);

    if (!deletedReason) {
      return res.status(404).json({ success: false, message: 'Reason not found' });
    }

    res.status(200).json({ success: true, message: 'Reason deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
