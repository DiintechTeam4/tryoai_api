import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Client from '../models/client.model.js';
import Transaction from '../models/transaction.model.js';

const signToken = (client) =>
  jwt.sign({ id: client._id, role: 'client' }, process.env.JWT_SECRET, { expiresIn: '7d' });

const clientResponse = (client, token) => ({
  success: true, token,
  name: client.name, email: client.email, clientId: client.clientId, role: 'client',
});

export const clientRegister = async (req, res) => {
  try {
    const { name, email, password, businessName, gstNo, panNo, mobileNo, city, pincode, address, websiteUrl, businessLogoKey } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email aur password required hain' });

    const exists = await Client.findOne({ email: email.trim().toLowerCase() });
    if (exists)
      return res.status(409).json({ success: false, message: 'Email already registered hai' });

    const hashed = await bcrypt.hash(password, 10);
    const businessLogoUrl = businessLogoKey ? `${process.env.R2_PUBLIC_URL}/${businessLogoKey}` : undefined;

    const client = await Client.create({
      name: name.trim(), email: email.trim().toLowerCase(), password: hashed,
      businessName, gstNo, panNo, mobileNo, city, pincode, address, websiteUrl,
      businessLogoKey: businessLogoKey || undefined, businessLogoUrl,
    });

    return res.status(201).json(clientResponse(client, signToken(client)));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const clientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email aur password required hain' });

    const client = await Client.findOne({ email: email.trim().toLowerCase() });
    if (!client)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, client.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    return res.json(clientResponse(client, signToken(client)));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const clientGoogleLogin = async (req, res) => {
  try {
    const { token, email } = req.body;
    if (!token || !email)
      return res.status(400).json({ success: false, message: 'Google token required hai' });

    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok)
      return res.status(401).json({ success: false, message: 'Google verification failed' });

    const payload = await response.json();
    if (payload.email !== email)
      return res.status(401).json({ success: false, message: 'Google verification failed' });

    let client = await Client.findOne({ email: payload.email.toLowerCase() });
    if (!client) {
      client = await Client.create({
        name: payload.name, email: payload.email.toLowerCase(),
        password: await bcrypt.hash(Math.random().toString(36), 10),
        isGoogleUser: true, googleId: payload.sub,
        googlePicture: payload.picture, emailVerified: payload.email_verified || false,
      });
    }

    return res.json(clientResponse(client, signToken(client)));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getClientProfile = async (req, res) => {
  try {
    const client = await Client.findById(req.user.id).select('-password');
    if (!client)
      return res.status(404).json({ success: false, message: 'Client nahi mila' });

    return res.json({
      success: true,
      data: {
        name: client.name, email: client.email,
        businessName: client.businessName, businessLogoUrl: client.businessLogoUrl,
        gstNo: client.gstNo, panNo: client.panNo, aadharNo: client.aadharNo,
        mobileNo: client.mobileNo, address: client.address,
        city: client.city, pincode: client.pincode, websiteUrl: client.websiteUrl,
        userId: client.clientId, clientId: client.clientId,
        isProfileCompleted: client.isProfileCompleted,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const PUBLIC_STORE_USER_FIELDS =
  '_id name brandName storeName brandLogo profileImage location city area pincode type clientId clientRef';

const fetchStoreUsers = async ({ clientId, publicOnly, page, limit }) => {
  const User = (await import('../models/user.model.js')).default;
  const selectFields = publicOnly
    ? PUBLIC_STORE_USER_FIELDS
    : '-password -otpCode -otpExpiry';

  const total = await User.countDocuments({ clientId });
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = limit ? Math.max(1, parseInt(limit, 10)) : 0;

  let query = User.find({ clientId }).select(selectFields).sort({ createdAt: -1 });
  if (parsedLimit > 0) {
    query = query.skip((parsedPage - 1) * parsedLimit).limit(parsedLimit);
  }

  const users = await query;
  const pages = parsedLimit > 0 ? Math.max(1, Math.ceil(total / parsedLimit)) : 1;

  return { users, total, page: parsedPage, pages };
};

export const getClientUsers = async (req, res) => {
  try {
    const { clientId } = req.params;

    if (req.user.role === 'client') {
      const self = await Client.findById(req.user.id);
      if (!self || self.clientId !== clientId)
        return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const publicOnly = req.user.role === 'user';
    const { users, total, page, pages } = await fetchStoreUsers({
      clientId,
      publicOnly,
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.json({ success: true, count: users.length, total, page, pages, users });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getPublicClientStores = async (req, res) => {
  try {
    const { clientId } = req.params;

    if (req.user.role === 'client') {
      const self = await Client.findById(req.user.id);
      if (!self || self.clientId !== clientId)
        return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { users, total, page, pages } = await fetchStoreUsers({
      clientId,
      publicOnly: true,
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.json({ success: true, count: users.length, total, page, pages, users });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getPublicClientsList = async (req, res) => {
  try {
    const clients = await Client.find()
      .select('clientId businessName name businessLogoUrl')
      .sort({ businessName: 1 });

    return res.json({ success: true, count: clients.length, data: clients });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const addUser = async (req, res) => {
  try {
    const { name, email, password, mobileNo, ...dynamicFields } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email aur password required hain' });

    const client = await Client.findById(req.user.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });

    const User = (await import('../models/user.model.js')).default;
    const exists = await User.findOne({ clientId: client.clientId, email: email.trim().toLowerCase() });
    if (exists) return res.status(409).json({ success: false, message: 'User with this email already exists' });

    const bcrypt = (await import('bcryptjs')).default;
    const hashed = await bcrypt.hash(password, 10);

    // Filter out disallowed dynamic overrides if necessary
    delete dynamicFields.clientId;
    delete dynamicFields.clientRef;
    delete dynamicFields._id;
    delete dynamicFields.__v;

    const user = await User.create({
      ...dynamicFields,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashed,
      clientId: client.clientId,
      clientRef: client._id,
      mobileNo: mobileNo || undefined,
      emailVerified: true,
      mobileVerified: true,
      whatsappVerified: true,
      isBasicProfileCompleted: true,
      isStylePreferenceCompleted: true,
      isAddressCompleted: true,
    });

    return res.status(201).json({ success: true, message: 'User created successfully', user: { _id: user._id, name: user.name, email: user.email, clientId: user.clientId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getUserToken = async (req, res) => {
  try {
    const { userId } = req.params;

    // Verify the requesting client owns this user
    const client = await Client.findById(req.user.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });

    const User = (await import('../models/user.model.js')).default;
    const user = await User.findById(userId);

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.clientId !== client.clientId)
      return res.status(403).json({ success: false, message: 'Access denied' });

    const token = jwt.sign(
      { id: user._id, role: 'user', clientId: user.clientId },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({ success: true, token, name: user.name, email: user.email, clientId: user.clientId });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getWalletHistory = async (req, res) => {
  try {
    const transactions = await Transaction.find({ clientId: req.user.id }).sort({ createdAt: -1 });
    const client = await Client.findById(req.user.id).select('walletBalance');
    
    return res.json({
      success: true,
      balance: client.walletBalance,
      data: transactions
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const addFunds = async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    const client = await Client.findById(req.user.id);
    client.walletBalance += Number(amount);
    await client.save();

    await Transaction.create({
      clientId: req.user.id,
      amount,
      type: 'credit',
      description: 'Funds added to wallet',
      status: 'completed'
    });

    return res.json({ success: true, message: 'Funds added successfully', balance: client.walletBalance });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
