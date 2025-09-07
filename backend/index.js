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
const Chat = require('./models/Chat');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});
// Make io accessible in route handlers
app.set('io', io);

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

  // Legacy event: keep handling 'send-message' which persists and emits 'new-message'
  socket.on('send-message', async (data) => {
    try {
      const chat = await Chat.findById(data.chatId);
      if (!chat) return;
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
      // Retrieve the saved message with generated _id and timestamps, and populate sender
      const savedChat = await Chat.findById(data.chatId).populate('messages.sender', 'name profilePicture');
      const savedMessage = savedChat.messages[savedChat.messages.length - 1];
      const payload = {
        _id: savedMessage._id,
        sender: savedMessage.sender,
        content: savedMessage.content,
        messageType: savedMessage.messageType,
        createdAt: savedMessage.createdAt,
        updatedAt: savedMessage.updatedAt,
        conversation: data.chatId,
      };
      io.to(data.chatId).emit('new-message', payload);
      // Also emit camelCase for clients listening to newMessage
      io.to(data.chatId).emit('newMessage', payload);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  });

  // New event to align with frontend: just relay already-saved message payload
  socket.on('sendMessage', (message) => {
    try {
      const roomId = message.conversation || message.chatId;
      if (!roomId) return;
      // Emit both styles for compatibility
      io.to(roomId).emit('newMessage', message);
      io.to(roomId).emit('new-message', message);
    } catch (error) {
      console.error('Error relaying message:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Import route files
const authRoutes = require('./routes/auth');
const restaurantAuthRoutes = require('./routes/restaurantAuth');
const adminRoutes = require('./routes/admin');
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
const feedRoutes = require('./routes/feed');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/restaurant-auth', restaurantAuthRoutes);
app.use('/api/admin', adminRoutes);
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
app.use('/api/feed', feedRoutes);

// Server Setup
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
