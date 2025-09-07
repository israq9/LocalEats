const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// Register Route
router.post('/register', async (req, res) => {
  const { name, email, password, userType, bio, phone, location } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Determine role approval status
    const requestedRole = userType || 'foodie';
    const roleApproved = requestedRole === 'foodie'; // Foodie role is auto-approved
    const actualUserType = roleApproved ? requestedRole : 'foodie'; // Default to foodie until approved

    // Create new user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      userType: actualUserType,
      requestedRole: requestedRole,
      roleApproved: roleApproved,
      bio,
      phone,
      location: location ? {
        address: location.address,
        city: location.city,
        coordinates: location.coordinates
      } : undefined
    });

    await user.save();

    // Generate JWT token
    const payload = { id: user._id, userType: user.userType };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    // Prepare response message
    let message = 'Account created successfully';
    if (!roleApproved) {
      message = 'Account created successfully. Your role request is pending admin approval.';
    }

    res.status(201).json({
      message,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        requestedRole: user.requestedRole,
        roleApproved: user.roleApproved,
        isInfluencer: user.isInfluencer,
        verified: user.verified
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});


// Login Route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    const payload = { 
      id: user._id, 
      userType: user.userType
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ 
      token, 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        isInfluencer: user.isInfluencer,
        verified: user.verified,
        profilePicture: user.profilePicture
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
