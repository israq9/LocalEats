const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());

// In-memory storage for demo
let users = [];
let posts = [];
let chats = [];

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, userType = 'foodie' } = req.body;
    
    // Check if user exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = {
      _id: Date.now().toString(),
      name,
      email,
      password: hashedPassword,
      userType,
      isInfluencer: false,
      verified: false,
      createdAt: new Date()
    };

    users.push(user);

    // Generate token
    const payload = { id: user._id, userType: user.userType };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '7d' });

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        isInfluencer: user.isInfluencer,
        verified: user.verified
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const payload = { id: user._id, userType: user.userType };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '7d' });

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

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = users.find(u => u._id === req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: { ...user, password: undefined } });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Posts routes
app.get('/api/posts/feed', authMiddleware, (req, res) => {
  res.json({ posts: posts.slice(0, 10) });
});

app.get('/api/posts/trending', (req, res) => {
  const trends = [
    { tag: 'pizza', count: 45 },
    { tag: 'sushi', count: 32 },
    { tag: 'vegan', count: 28 },
    { tag: 'dessert', count: 24 },
    { tag: 'spicy', count: 19 },
  ];
  res.json({ trends });
});

app.post('/api/posts', authMiddleware, (req, res) => {
  const post = {
    _id: Date.now().toString(),
    author: req.user.id,
    ...req.body,
    likes: [],
    comments: [],
    createdAt: new Date()
  };
  posts.unshift(post);
  res.status(201).json({ post });
});

// Users routes
app.get('/api/users/suggestions', authMiddleware, (req, res) => {
  const suggestions = users.filter(u => u._id !== req.user.id).slice(0, 5);
  res.json({ suggestions: suggestions.map(u => ({ ...u, password: undefined })) });
});

// User profile endpoints
app.get('/api/users/:userId', (req, res) => {
  const user = users.find(u => u._id === req.params.userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json({ ...user, password: undefined });
});

app.get('/api/posts/user/:userId', (req, res) => {
  const userPosts = posts.filter(p => p.author === req.params.userId);
  res.json({ posts: userPosts });
});

// Restaurant endpoints
app.get('/api/users/restaurants', (req, res) => {
  const restaurants = users.filter(u => u.userType === 'restaurant');
  res.json({ restaurants });
});

app.get('/api/users/saved-restaurants', authMiddleware, (req, res) => {
  res.json({ restaurants: [] });
});

// Booking endpoints
app.get('/api/bookings/my-bookings', authMiddleware, (req, res) => {
  res.json({ bookings: [] });
});

// Challenge endpoints
app.get('/api/challenges', authMiddleware, (req, res) => {
  res.json({ challenges: [] });
});

app.get('/api/challenges/my-challenges', authMiddleware, (req, res) => {
  res.json({ challenges: [] });
});

// Contest endpoints
app.get('/api/contests', authMiddleware, (req, res) => {
  res.json({ contests: [] });
});

app.get('/api/contests/my-entries', authMiddleware, (req, res) => {
  res.json({ entries: [] });
});

// Chat endpoints
app.get('/api/chat/conversations', authMiddleware, (req, res) => {
  res.json({ conversations: [] });
});

// Recipe endpoints
app.get('/api/recipes', authMiddleware, (req, res) => {
  res.json({ recipes: [] });
});

app.get('/api/recipes/my-recipes', authMiddleware, (req, res) => {
  res.json({ recipes: [] });
});

// Menu endpoints
app.get('/api/restaurants/owner/me', authMiddleware, (req, res) => {
  const user = users.find(u => u._id === req.user.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  // Return restaurant data with menu
  const restaurant = {
    _id: user._id,
    name: user.name,
    email: user.email,
    menu: user.menu || []
  };
  
  res.json({ restaurant });
});

app.put('/api/restaurants/owner/me/menu', authMiddleware, (req, res) => {
  const { menu } = req.body;
  const userIndex = users.findIndex(u => u._id === req.user.id);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  users[userIndex].menu = menu;
  res.json({ message: 'Menu updated successfully', menu });
});

// Allergies endpoints
app.get('/api/allergies/profile', authMiddleware, (req, res) => {
  const user = users.find(u => u._id === req.user.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  res.json({
    allergies: user.allergies || [],
    dietaryRestrictions: user.dietaryRestrictions || []
  });
});

app.put('/api/allergies/profile', authMiddleware, (req, res) => {
  const { allergies, dietaryRestrictions } = req.body;
  const userIndex = users.findIndex(u => u._id === req.user.id);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  users[userIndex].allergies = allergies || [];
  users[userIndex].dietaryRestrictions = dietaryRestrictions || [];
  
  res.json({
    message: 'Allergy profile updated',
    allergies: users[userIndex].allergies,
    dietaryRestrictions: users[userIndex].dietaryRestrictions
  });
});

app.post('/api/allergies/check', authMiddleware, (req, res) => {
  const { ingredients, dishName } = req.body;
  const user = users.find(u => u._id === req.user.id);
  
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  const userAllergies = user.allergies || [];
  const userRestrictions = user.dietaryRestrictions || [];
  
  const alerts = [];
  const warnings = [];

  // Check for allergens in ingredients
  if (ingredients && Array.isArray(ingredients)) {
    ingredients.forEach(ingredient => {
      const lowerIngredient = ingredient.toLowerCase();
      
      // Check for allergies
      userAllergies.forEach(allergy => {
        if (lowerIngredient.includes(allergy.toLowerCase())) {
          alerts.push({
            type: 'allergy',
            allergen: allergy,
            ingredient: ingredient,
            severity: 'high',
            message: `Contains ${allergy} - AVOID`
          });
        }
      });

      // Check for dietary restrictions
      userRestrictions.forEach(restriction => {
        const restrictionLower = restriction.toLowerCase();
        if (
          (restrictionLower === 'vegetarian' && ['meat', 'chicken', 'beef', 'pork', 'fish'].some(meat => lowerIngredient.includes(meat))) ||
          (restrictionLower === 'vegan' && ['meat', 'chicken', 'beef', 'pork', 'fish', 'dairy', 'milk', 'cheese', 'butter', 'egg'].some(animal => lowerIngredient.includes(animal))) ||
          (restrictionLower === 'gluten-free' && ['wheat', 'gluten', 'flour'].some(gluten => lowerIngredient.includes(gluten))) ||
          (restrictionLower === 'dairy-free' && ['milk', 'cheese', 'butter', 'cream', 'yogurt'].some(dairy => lowerIngredient.includes(dairy)))
        ) {
          warnings.push({
            type: 'dietary_restriction',
            restriction: restriction,
            ingredient: ingredient,
            severity: 'medium',
            message: `Contains ${ingredient} - May conflict with ${restriction} diet`
          });
        }
      });
    });
  }

  const isSafe = alerts.length === 0;
  const hasWarnings = warnings.length > 0;

  res.json({
    dishName,
    isSafe,
    hasWarnings,
    alerts,
    warnings,
    recommendation: isSafe ? 
      (hasWarnings ? 'Proceed with caution' : 'Safe to consume') : 
      'NOT RECOMMENDED - Contains allergens'
  });
});

app.get('/api/allergies/common', (req, res) => {
  const commonAllergens = [
    'Milk', 'Eggs', 'Fish', 'Shellfish', 'Tree nuts', 'Peanuts', 
    'Wheat', 'Soybeans', 'Sesame', 'Mustard', 'Celery', 'Lupin'
  ];

  const dietaryRestrictions = [
    'Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'Nut-free', 
    'Keto', 'Paleo', 'Low-sodium', 'Sugar-free'
  ];

  res.json({ commonAllergens, dietaryRestrictions });
});

// Admin middleware
const adminMiddleware = (req, res, next) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ 
      message: 'Access denied. Admin privileges required.' 
    });
  }
  next();
};

// Admin endpoints
app.get('/api/admin/users', authMiddleware, adminMiddleware, (req, res) => {
  const filteredUsers = users.map(u => ({ ...u, password: undefined }));
  res.json({ users: filteredUsers });
});

app.get('/api/admin/restaurants', authMiddleware, adminMiddleware, (req, res) => {
  const restaurants = users.filter(u => u.userType === 'restaurant').map(u => ({
    _id: u._id,
    name: u.name,
    email: u.email,
    restaurantDetails: {
      cuisine: u.cuisine || [],
      verified: u.verified || false
    },
    location: u.location || {},
    profilePicture: u.profilePicture
  }));
  res.json({ restaurants });
});

app.get('/api/admin/stats', authMiddleware, adminMiddleware, (req, res) => {
  const totalUsers = users.length;
  const totalRestaurants = users.filter(u => u.userType === 'restaurant').length;
  const totalInfluencers = users.filter(u => u.isInfluencer).length;
  
  res.json({
    stats: {
      totalUsers,
      totalRestaurants,
      totalInfluencers
    }
  });
});

app.get('/api/admin/reports', authMiddleware, adminMiddleware, (req, res) => {
  res.json({ reports: [] });
});

app.post('/api/admin/verify-user', authMiddleware, adminMiddleware, (req, res) => {
  const { userId, isInfluencer } = req.body;
  const userIndex = users.findIndex(u => u._id === userId);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  users[userIndex].verified = true;
  users[userIndex].isInfluencer = isInfluencer || false;
  users[userIndex].verifiedBy = req.user.id;
  users[userIndex].verificationDate = new Date();
  
  res.json({
    message: `User ${isInfluencer ? 'verified as influencer' : 'verified'} successfully`,
    user: { ...users[userIndex], password: undefined }
  });
});

app.post('/api/admin/verify-restaurant', authMiddleware, adminMiddleware, (req, res) => {
  const { restaurantId } = req.body;
  const userIndex = users.findIndex(u => u._id === restaurantId);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'Restaurant not found' });
  }
  
  users[userIndex].verified = true;
  users[userIndex].verifiedBy = req.user.id;
  users[userIndex].verificationDate = new Date();
  
  res.json({
    message: 'Restaurant verified successfully',
    restaurant: { ...users[userIndex], password: undefined }
  });
});

app.post('/api/admin/suspend-user', authMiddleware, adminMiddleware, (req, res) => {
  const { userId } = req.body;
  const userIndex = users.findIndex(u => u._id === userId);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  // Prevent admin from suspending themselves
  if (userId === req.user.id) {
    return res.status(400).json({ 
      message: 'Cannot suspend your own account.' 
    });
  }
  
  users[userIndex].accountStatus = 'suspended';
  users[userIndex].suspendedBy = req.user.id;
  users[userIndex].suspendedAt = new Date();
  
  res.json({
    message: 'User suspended successfully',
    user: { ...users[userIndex], password: undefined }
  });
});

// Socket.io for real-time features
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`LocalEat backend server running on http://localhost:${PORT}`);
  console.log('Using in-memory storage for demo purposes');
});
