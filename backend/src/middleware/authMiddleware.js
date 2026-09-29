const jwt = require('jsonwebtoken');
const User = require('../models/User');

const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    if (payload.tokenType !== 'access') {
      return res.status(401).json({ success: false, message: 'Invalid access token.' });
    }

    const user = await User.findById(payload.sub);
    if (!user || user.status !== 'active') {
      return res.status(401).json({ success: false, message: 'User account is not active.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Access token expired.' });
    }

    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }
};

module.exports = { requireAuth };
