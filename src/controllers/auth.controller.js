import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Staff from '../models/staff.model.js';

const signToken = (staff) =>
  jwt.sign({ id: staff._id, role: staff.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const staffResponse = (staff, token) => ({
  success: true, token,
  name: staff.name, email: staff.email, role: staff.role,
});

export const superadminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email aur password required hain' });

    const staff = await Staff.findOne({ email: email.trim().toLowerCase(), role: 'superadmin' });
    if (!staff)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    return res.json(staffResponse(staff, signToken(staff)));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email aur password required hain' });

    const staff = await Staff.findOne({ email: email.trim().toLowerCase(), role: 'admin' });
    if (!staff)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    return res.json(staffResponse(staff, signToken(staff)));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const adminGoogleLogin = async (req, res) => {
  try {
    const { credential, email } = req.body;
    if (!credential || !email)
      return res.status(400).json({ success: false, message: 'Google credential required hai' });

    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${credential}` },
    });
    if (!response.ok)
      return res.status(401).json({ success: false, message: 'Google verification failed' });

    const payload = await response.json();
    if (payload.email !== email)
      return res.status(401).json({ success: false, message: 'Google verification failed' });

    const staff = await Staff.findOne({ email: payload.email.toLowerCase(), role: 'admin' });
    if (!staff)
      return res.status(403).json({ success: false, message: 'Ye Google account admin ke liye registered nahi hai' });

    return res.json(staffResponse(staff, signToken(staff)));
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Google verification failed' });
  }
};
