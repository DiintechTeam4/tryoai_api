import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Staff from '../models/staff.model.js';
import Client from '../models/client.model.js';

export const registerAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Saare fields required hain' });

    const exists = await Staff.findOne({ email: email.trim().toLowerCase() });
    if (exists)
      return res.status(409).json({ success: false, message: 'Email already registered hai' });

    const hashed = await bcrypt.hash(password, 10);
    const admin = await Staff.create({ name: name.trim(), email: email.trim().toLowerCase(), password: hashed, role: 'admin' });

    res.status(201).json({ success: true, message: 'Admin created', data: { _id: admin._id, name: admin.name, email: admin.email, role: admin.role, createdAt: admin.createdAt } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAdmins = async (req, res) => {
  try {
    const admins = await Staff.find({ role: 'admin' }).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: admins.length, data: admins });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const admin = await Staff.findOneAndDelete({ _id: req.params.id, role: 'admin' });
    if (!admin)
      return res.status(404).json({ success: false, message: 'Admin nahi mila' });
    res.json({ success: true, message: 'Admin deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getClients = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? { createdBy: req.user.id } : {};
    const clients = await Client.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: clients.length, data: clients });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getClientToken = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id).select('-password');
    if (!client)
      return res.status(404).json({ success: false, message: 'Client nahi mila' });

    const token = jwt.sign({ id: client._id, role: 'client' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ success: true, token, clientId: client.clientId, name: client.name, email: client.email });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAdminToken = async (req, res) => {
  try {
    const admin = await Staff.findOne({ _id: req.params.id, role: 'admin' }).select('-password');
    if (!admin)
      return res.status(404).json({ success: false, message: 'Admin nahi mila' });

    const token = jwt.sign({ id: admin._id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ success: true, token, name: admin.name, email: admin.email });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const registerClient = async (req, res) => {
  try {
    const { name, email, password, businessName, websiteUrl, city, pincode, gstNo, panNo, aadharNo, mobileNo, address, businessLogoKey } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email aur password required hain' });

    const exists = await Client.findOne({ email: email.trim().toLowerCase() });
    if (exists)
      return res.status(409).json({ success: false, message: 'Email already registered hai' });

    const hashed = await bcrypt.hash(password, 10);
    const businessLogoUrl = businessLogoKey
      ? `${process.env.R2_PUBLIC_URL}/${businessLogoKey}`
      : undefined;

    const client = await Client.create({
      name: name.trim(), email: email.trim().toLowerCase(), password: hashed,
      businessName: businessName || undefined, websiteUrl: websiteUrl || undefined,
      city: city || undefined, pincode: pincode || undefined,
      gstNo: gstNo || undefined, panNo: panNo || undefined,
      aadharNo: aadharNo || undefined, mobileNo: mobileNo || undefined,
      address: address || undefined,
      businessLogoKey: businessLogoKey || undefined, businessLogoUrl,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: 'Client created', data: { _id: client._id, name: client.name, email: client.email, clientId: client.clientId, createdAt: client.createdAt } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateClient = async (req, res) => {
  try {
    const { name, email, password, businessName, websiteUrl, city, pincode, gstNo, panNo, aadharNo, mobileNo, address, businessLogoKey } = req.body;
    
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client nahi mila' });

    if (email && email.trim().toLowerCase() !== client.email) {
      const exists = await Client.findOne({ email: email.trim().toLowerCase() });
      if (exists) return res.status(409).json({ success: false, message: 'Email already registered hai' });
      client.email = email.trim().toLowerCase();
    }

    if (name) client.name = name.trim();
    if (password) client.password = await bcrypt.hash(password, 10);
    
    if (businessName !== undefined) client.businessName = businessName;
    if (websiteUrl !== undefined) client.websiteUrl = websiteUrl;
    if (city !== undefined) client.city = city;
    if (pincode !== undefined) client.pincode = pincode;
    if (gstNo !== undefined) client.gstNo = gstNo;
    if (panNo !== undefined) client.panNo = panNo;
    if (aadharNo !== undefined) client.aadharNo = aadharNo;
    if (mobileNo !== undefined) client.mobileNo = mobileNo;
    if (address !== undefined) client.address = address;
    
    if (businessLogoKey) {
      client.businessLogoKey = businessLogoKey;
      client.businessLogoUrl = `${process.env.R2_PUBLIC_URL}/${businessLogoKey}`;
    }

    await client.save();

    res.json({ success: true, message: 'Client updated', data: { _id: client._id, name: client.name, email: client.email, clientId: client.clientId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteClient = async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client)
      return res.status(404).json({ success: false, message: 'Client nahi mila' });
    res.json({ success: true, message: 'Client deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
