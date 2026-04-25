import jwt from 'jsonwebtoken';

const authMiddleware = (roles = []) => (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(/\s+/)[1];
  
  if (!token || token === 'null' || token === 'undefined')
    return res.status(401).json({ success: false, message: 'Token required' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (roles.length && !roles.includes(decoded.role))
      return res.status(403).json({ success: false, message: 'Access denied' });
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

export default authMiddleware;
