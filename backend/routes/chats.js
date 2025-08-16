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

    if (!chat || !chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = chat.messages
      .slice(-(page * limit))
      .reverse();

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
    
    if (!chat || !chat.participants.includes(req.user.id)) {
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

module.exports = router;
