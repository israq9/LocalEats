// models/Chat.js
const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  messageType: { type: String, enum: ['text', 'image', 'location', 'recipe'], default: 'text' },
  imageUrl: { type: String },
  location: {
    name: { type: String },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
  readBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: Date.now }
  }],
  reactions: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    emoji: { type: String }
  }]
}, { timestamps: true });

const ChatSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  chatType: { type: String, enum: ['direct', 'group', 'restaurant'], default: 'direct' },
  chatName: { type: String }, // For group chats
  chatImage: { type: String }, // For group chats
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }, // For restaurant chats
  
  messages: [MessageSchema],
  
  lastMessage: {
    content: { type: String },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date }
  },
  
  // Group chat settings
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  settings: {
    allowInvites: { type: Boolean, default: true },
    muteNotifications: { type: Boolean, default: false }
  }
}, { timestamps: true });

const Chat = mongoose.model('Chat', ChatSchema);

module.exports = Chat;
