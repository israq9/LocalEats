const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const authMiddleware = require('../middlewares/authMiddleware');

// Get user's chats
router.get('/', authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.user.id
    })
    .populate('participants', 'name profilePicture')
    .populate('restaurant', 'name')
    .populate('lastMessage.sender', 'name')
    .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching chats', error });
  }
});

// Create new chat
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { participants, chatType, chatName, restaurant } = req.body;
    
    const chatData = {
      participants: [req.user.id, ...participants],
      chatType,
      chatName,
      restaurant
    };

    if (chatType === 'group') {
      chatData.admins = [req.user.id];
    }

    const chat = new Chat(chatData);
    await chat.save();
    
    await chat.populate('participants', 'name profilePicture');
    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ message: 'Error creating chat', error });
  }
});

// Get chat messages
router.get('/:chatId/messages', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    
    const chat = await Chat.findById(req.params.chatId)
      .populate('messages.sender', 'name profilePicture')
      .populate('messages.recipe', 'title images');

    const isParticipant = chat && chat.participants.some(p => p.toString() === req.user.id);
    if (!chat || !isParticipant) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = chat.messages
      .slice(-(page * limit));

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching messages', error });
  }
});

// Add reaction to message
router.post('/:chatId/messages/:messageId/react', authMiddleware, async (req, res) => {
  try {
    const { emoji } = req.body;
    const chat = await Chat.findById(req.params.chatId);
    
    const isParticipant = chat && chat.participants.some(p => p.toString() === req.user.id);
    if (!chat || !isParticipant) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const message = chat.messages.id(req.params.messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Remove existing reaction from this user
    message.reactions = message.reactions.filter(
      reaction => reaction.user.toString() !== req.user.id
    );

    // Add new reaction
    message.reactions.push({
      user: req.user.id,
      emoji
    });

    await chat.save();
    res.json({ message: 'Reaction added' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding reaction', error });
  }
});

// Send a message via REST
router.post('/:chatId/messages', authMiddleware, async (req, res) => {
  try {
    const { content, messageType = 'text' } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const chat = await Chat.findById(req.params.chatId);
    const isParticipant = chat && chat.participants.some(p => p.toString() === req.user.id);
    if (!chat || !isParticipant) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const newMessage = {
      sender: req.user.id,
      content: content.trim(),
      messageType,
    };

    chat.messages.push(newMessage);
    chat.lastMessage = {
      content: newMessage.content,
      sender: req.user.id,
      timestamp: new Date(),
    };

    await chat.save();

    // Retrieve populated saved message
    const savedChat = await Chat.findById(req.params.chatId)
      .populate('messages.sender', 'name profilePicture');
    const savedMessage = savedChat.messages[savedChat.messages.length - 1];

    const payload = {
      _id: savedMessage._id,
      sender: savedMessage.sender,
      content: savedMessage.content,
      messageType: savedMessage.messageType,
      createdAt: savedMessage.createdAt,
      updatedAt: savedMessage.updatedAt,
      conversation: req.params.chatId,
    };

    // Emit socket events if io is available
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.chatId).emit('new-message', payload);
      io.to(req.params.chatId).emit('newMessage', payload);
    }

    res.status(201).json(payload);
  } catch (error) {
    res.status(500).json({ message: 'Error sending message', error });
  }
});

// Mark messages as read
router.put('/:chatId/read', authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);
    const isParticipant = chat && chat.participants.some(p => p.toString() === req.user.id);
    if (!chat || !isParticipant) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const now = new Date();
    chat.messages.forEach(msg => {
      const already = msg.readBy?.some(r => r.user?.toString() === req.user.id);
      if (!already) {
        msg.readBy = msg.readBy || [];
        msg.readBy.push({ user: req.user.id, readAt: now });
      }
    });

    await chat.save();

    const io = req.app.get('io');
    if (io) {
      io.to(req.params.chatId).emit('messageRead', { conversationId: req.params.chatId, userId: req.user.id });
    }

    res.json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Error marking as read', error });
  }
});

module.exports = router;
