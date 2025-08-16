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

// Taste Buddy endpoints
app.get('/api/users/taste-buddies', authMiddleware, (req, res) => {
  res.json({ tasteBuddies: [] });
});

app.get('/api/users/taste-buddy-suggestions', authMiddleware, (req, res) => {
  res.json({ suggestions: [] });
});

app.get('/api/users/taste-buddy-requests', authMiddleware, (req, res) => {
  res.json({ requests: [] });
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
