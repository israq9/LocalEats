const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Restaurant = require('../models/Restaurant');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// Restaurant Registration Route
router.post('/register', async (req, res) => {
  const {
    email,
    password,
    name,
    description,
    cuisine,
    address,
    contact,
    priceRange,
    openHours,
    capacity,
    amenities,
    acceptsReservations
  } = req.body;

  try {
    // Check if restaurant already exists
    const existingRestaurant = await Restaurant.findOne({ email });
    if (existingRestaurant) {
      return res.status(400).json({ message: 'Restaurant with this email already exists' });
    }

    // Validate required fields
    if (!email || !password || !name || !address || !contact?.phone) {
      return res.status(400).json({ 
        message: 'Please provide all required fields: email, password, name, address, and phone number' 
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new restaurant
    const restaurant = new Restaurant({
      email,
      password: hashedPassword,
      name,
      description,
      cuisine: cuisine || [],
      address: {
        street: address.street,
        city: address.city,
        state: address.state,
        zipCode: address.zipCode,
        coordinates: address.coordinates
      },
      contact: {
        phone: contact.phone,
        email: contact.email || email, // Use login email as default contact email
        website: contact.website
      },
      priceRange,
      openHours: openHours || {
        monday: { open: '09:00', close: '22:00', closed: false },
        tuesday: { open: '09:00', close: '22:00', closed: false },
        wednesday: { open: '09:00', close: '22:00', closed: false },
        thursday: { open: '09:00', close: '22:00', closed: false },
        friday: { open: '09:00', close: '23:00', closed: false },
        saturday: { open: '09:00', close: '23:00', closed: false },
        sunday: { open: '10:00', close: '21:00', closed: false }
      },
      capacity,
      amenities: amenities || [],
      acceptsReservations: acceptsReservations !== undefined ? acceptsReservations : true,
      accountStatus: 'pending' // Restaurants start as pending until verified
    });

    await restaurant.save();

    // Generate JWT token
    const payload = { 
      id: restaurant._id, 
      type: 'restaurant',
      email: restaurant.email 
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'Restaurant account created successfully. Your account is pending verification by our admin team.',
      token,
      restaurant: {
        _id: restaurant._id,
        name: restaurant.name,
        email: restaurant.email,
        accountStatus: restaurant.accountStatus,
        isVerified: restaurant.isVerified,
        address: restaurant.address,
        contact: restaurant.contact
      }
    });
  } catch (err) {
    console.error('Restaurant registration error:', err);
    res.status(500).json({ message: 'Server error during restaurant registration' });
  }
});

// Restaurant Login Route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const restaurant = await Restaurant.findOne({ email });

    if (!restaurant) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, restaurant.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Check if account is suspended or banned
    if (restaurant.accountStatus === 'suspended') {
      return res.status(403).json({ 
        message: "Your account has been suspended. Please contact support.",
        suspensionReason: restaurant.suspensionReason
      });
    }

    if (restaurant.accountStatus === 'banned') {
      return res.status(403).json({ 
        message: "Your account has been banned. Please contact support." 
      });
    }

    // Update last active
    restaurant.lastActive = new Date();
    await restaurant.save();

    const payload = { 
      id: restaurant._id, 
      type: 'restaurant',
      email: restaurant.email
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ 
      token, 
      restaurant: {
        _id: restaurant._id,
        name: restaurant.name,
        email: restaurant.email,
        accountStatus: restaurant.accountStatus,
        isVerified: restaurant.isVerified,
        profilePicture: restaurant.profilePicture,
        address: restaurant.address,
        contact: restaurant.contact,
        cuisine: restaurant.cuisine,
        priceRange: restaurant.priceRange,
        rating: restaurant.rating
      }
    });
  } catch (err) {
    console.error('Restaurant login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current restaurant profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    // Check if the authenticated user is a restaurant
    if (req.user.type !== 'restaurant') {
      return res.status(403).json({ message: 'Access denied. Restaurant account required.' });
    }

    const restaurant = await Restaurant.findById(req.user.id).select('-password');
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    res.json({ restaurant });
  } catch (err) {
    console.error('Get restaurant error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update restaurant profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    // Check if the authenticated user is a restaurant
    if (req.user.type !== 'restaurant') {
      return res.status(403).json({ message: 'Access denied. Restaurant account required.' });
    }

    const {
      name,
      description,
      cuisine,
      address,
      contact,
      priceRange,
      openHours,
      capacity,
      amenities,
      acceptsReservations,
      profilePicture,
      coverPhoto
    } = req.body;

    const restaurant = await Restaurant.findById(req.user.id);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    // Update fields if provided
    if (name) restaurant.name = name;
    if (description !== undefined) restaurant.description = description;
    if (cuisine) restaurant.cuisine = cuisine;
    if (address) restaurant.address = { ...restaurant.address, ...address };
    if (contact) restaurant.contact = { ...restaurant.contact, ...contact };
    if (priceRange) restaurant.priceRange = priceRange;
    if (openHours) restaurant.openHours = { ...restaurant.openHours, ...openHours };
    if (capacity !== undefined) restaurant.capacity = capacity;
    if (amenities) restaurant.amenities = amenities;
    if (acceptsReservations !== undefined) restaurant.acceptsReservations = acceptsReservations;
    if (profilePicture !== undefined) restaurant.profilePicture = profilePicture;
    if (coverPhoto !== undefined) restaurant.coverPhoto = coverPhoto;

    await restaurant.save();

    res.json({ 
      message: 'Profile updated successfully',
      restaurant: await Restaurant.findById(req.user.id).select('-password')
    });
  } catch (err) {
    console.error('Update restaurant profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
