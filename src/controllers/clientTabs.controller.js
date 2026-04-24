import ClientTabs from '../models/clientTabs.model.js';
import Client from '../models/client.model.js';

export const getTabs = async (req, res) => {
  try {
    const { clientId } = req.params;
    let clientTabs = await ClientTabs.findOne({ clientId });

    if (!clientTabs) {
      if (clientId !== 'DEFAULT') {
        const client = await Client.findOne({ clientId });
        if (!client)
          return res.status(404).json({ success: false, message: 'Client nahi mila' });
      }

      // Fetch the master template from DB
      let defaultTemplate = await ClientTabs.findOne({ clientId: 'DEFAULT' });
      
      // If no template exists yet, create the baseline (Overview, Users, Profile)
      if (!defaultTemplate) {
        const baseStaticTabs = [
          { name: 'Overview', icon: 'fa-home', order: 0, enabled: true, categories: [] },
          { name: 'Users', icon: 'fa-users', order: 1, enabled: true, categories: [] },
          { name: 'Profile', icon: 'fa-user', order: 2, enabled: true, categories: [] }
        ];
        defaultTemplate = await ClientTabs.create({ clientId: 'DEFAULT', tabs: baseStaticTabs });
      }

      // If we're just requesting the DEFAULT template itself, return it early
      if (clientId === 'DEFAULT') {
        return res.json({ success: true, tabs: defaultTemplate.tabs });
      }

      // For a real client, clone the template and generate fresh IDs
      const clonedTabs = defaultTemplate.tabs.map(tab => {
        const tabObj = tab.toObject ? tab.toObject() : tab;
        return {
          ...tabObj,
          _id: undefined, // Let mongoose generate a new ObjectId
          id: `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        };
      });

      // Save the cloned tabs to the new client
      const clientRecord = await Client.findOne({ clientId });
      clientTabs = await ClientTabs.create({ clientId, clientRef: clientRecord._id, tabs: clonedTabs });
    }

    return res.json({ success: true, tabs: clientTabs.tabs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const saveTabs = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { tabs } = req.body;
    if (!Array.isArray(tabs))
      return res.status(400).json({ success: false, message: 'tabs array required hai' });

    const clientTabs = await ClientTabs.findOneAndUpdate(
      { clientId },
      { $set: { tabs } },
      { new: true, upsert: true }
    );

    return res.json({ success: true, tabs: clientTabs.tabs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getProfileSchema = async (req, res) => {
  try {
    const { clientId } = req.params;
    const clientTabs = await ClientTabs.findOne({ clientId });
    return res.json({ success: true, profileSchema: clientTabs?.profileSchema || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const saveProfileSchema = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { profileSchema } = req.body;
    if (!Array.isArray(profileSchema))
      return res.status(400).json({ success: false, message: 'profileSchema array required hai' });

    const clientTabs = await ClientTabs.findOneAndUpdate(
      { clientId },
      { $set: { profileSchema } },
      { new: true, upsert: true }
    );

    return res.json({ success: true, profileSchema: clientTabs.profileSchema });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getUserTabs = async (req, res) => {
  try {
    const { clientId } = req.params;
    let clientTabs = await ClientTabs.findOne({ clientId });

    if (!clientTabs) {
      if (clientId !== 'DEFAULT') {
        const client = await Client.findOne({ clientId });
        if (!client) return res.status(404).json({ success: false, message: 'Client nahi mila' });
      }

      // Default User Tabs (e.g. Overview, Profile, Settings)
      const defaultUserTabs = [
        { name: 'Overview', icon: 'fa-home', order: 0, enabled: true, categories: [] },
        { name: 'Available Plots', icon: 'fa-cube', order: 1, enabled: true, categories: [] },
        { name: 'Reels', icon: 'fa-video', order: 2, enabled: true, categories: [] },
        { name: 'Profile', icon: 'fa-user', order: 3, enabled: true, categories: [] }
      ];

      if (clientId === 'DEFAULT') {
        return res.json({ success: true, userTabs: defaultUserTabs });
      }

      const clientRecord = await Client.findOne({ clientId });
      clientTabs = await ClientTabs.create({ clientId, clientRef: clientRecord._id, userTabs: defaultUserTabs });
    } else if (!clientTabs.userTabs || clientTabs.userTabs.length === 0) {
      // Initialize if empty
      const defaultUserTabs = [
        { name: 'Overview', icon: 'fa-home', order: 0, enabled: true, categories: [] },
        { name: 'Available Plots', icon: 'fa-cube', order: 1, enabled: true, categories: [] },
        { name: 'Reels', icon: 'fa-video', order: 2, enabled: true, categories: [] },
        { name: 'Profile', icon: 'fa-user', order: 3, enabled: true, categories: [] }
      ];
      clientTabs.userTabs = defaultUserTabs;
      await clientTabs.save();
    }

    return res.json({ success: true, userTabs: clientTabs.userTabs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const saveUserTabs = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { userTabs } = req.body;
    if (!Array.isArray(userTabs))
      return res.status(400).json({ success: false, message: 'userTabs array required hai' });

    const clientTabs = await ClientTabs.findOneAndUpdate(
      { clientId },
      { $set: { userTabs } },
      { new: true, upsert: true }
    );

    return res.json({ success: true, userTabs: clientTabs.userTabs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
