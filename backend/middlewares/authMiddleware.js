// middlewares/authMiddleware.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');

module.exports = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    if (!decoded.id) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Check if this is a restaurant or user token
    if (decoded.type === 'restaurant') {
      // Handle restaurant authentication
      const restaurant = await Restaurant.findById(decoded.id).select('accountStatus isActive');
      if (!restaurant) {
        return res.status(401).json({ error: 'Restaurant not found' });
      }

      // Check if restaurant account is active
      if (!restaurant.isActive || restaurant.accountStatus === 'banned') {
        return res.status(401).json({ error: 'Account is inactive or banned' });
      }

      // Set restaurant info in request
      req.user = { 
        id: decoded.id,
        type: 'restaurant',
        email: decoded.email
      };
    } else {
      // Handle user authentication (existing logic)
      const user = await User.findById(decoded.id).select('userType accountStatus isActive roleApproved requestedRole');
      if (!user) {
        return res.status(401).json({ error: 'User not found' });
      }

      // Check if user account is active
      if (!user.isActive || user.accountStatus !== 'active') {
        return res.status(401).json({ error: 'Account is inactive or suspended' });
      }

      // Check if user's role is approved (for non-foodie roles)
      if (user.userType !== 'foodie' && !user.roleApproved) {
        return res.status(403).json({ 
          error: 'Your role request is pending admin approval. Please wait for approval to access this feature.' 
        });
      }

      // Set user info in request
      req.user = { 
        id: decoded.id,
        type: 'user',
        userType: user.userType || 'foodie',
        restaurantId: decoded.restaurantId
      };
    }
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};