const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Post = require('./models/Post');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware to handle authentication via JWT
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;  // Attach the user object to req
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

app.use(cors());
app.use(bodyParser.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// Route to fetch the user profile
app.get('/api/user/profile', authMiddleware, async (req, res) => {
  const userId = req.user.id;  // Get the userId from the authenticated token

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ message: 'Error fetching user profile' });
  }
});

// Route to update the user profile
app.put('/api/user/update-profile', authMiddleware, async (req, res) => {
  const { name, email, profilePicture } = req.body;
  const userId = req.user.id;

  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { name, email, profilePicture },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(updatedUser);
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// Socket.io for real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-chat', (chatId) => {
    socket.join(chatId);
  });

  socket.on('send-message', async (data) => {
    try {
      const chat = await Chat.findById(data.chatId);
      const newMessage = {
        sender: data.senderId,
        content: data.content,
        messageType: data.messageType || 'text'
      };
      
      chat.messages.push(newMessage);
      chat.lastMessage = {
        content: data.content,
        sender: data.senderId,
        timestamp: new Date()
      };
      
      await chat.save();
      io.to(data.chatId).emit('new-message', newMessage);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Import route files
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const restaurantRoutes = require('./routes/restaurants');
const bookingRoutes = require('./routes/bookings');
const chatRoutes = require('./routes/chats');
const challengeRoutes = require('./routes/challenges');
const recipeRoutes = require('./routes/recipes');
const contestRoutes = require('./routes/contests');
const memoryRoutes = require('./routes/memories');
const userRoutes = require('./routes/users');
const allergyRoutes = require('./routes/allergies');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/users', userRoutes);
app.use('/api/allergies', allergyRoutes);

// Server Setup
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
