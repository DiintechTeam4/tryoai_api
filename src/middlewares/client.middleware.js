import Client from '../models/client.model.js';

const clientMiddleware = async (req, res, next) => {
  try {
    const clientId = req.params.clientId;
    if (!clientId)
      return res.status(400).json({ success: false, message: 'clientId URL param required hai' });

    const client = await Client.findOne({ clientId });
    if (!client)
      return res.status(404).json({ success: false, message: 'Client nahi mila' });

    req.clientId = clientId;
    req.client = client;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export default clientMiddleware;
