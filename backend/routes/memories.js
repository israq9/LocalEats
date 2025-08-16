const express = require('express');
const router = express.Router();
const DiningMemory = require('../models/DiningMemory');
const authMiddleware = require('../middlewares/authMiddleware');

// Get user's dining memories
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const memories = await DiningMemory.find({ user: req.user.id })
      .populate('restaurant', 'name cuisine address images')
      .populate('diningCompanions.user', 'name profilePicture')
      .sort({ visitDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json(memories);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching memories', error });
  }
});

// Create new dining memory
router.post('/', authMiddleware, async (req, res) => {
  try {
    const memoryData = {
      ...req.body,
      user: req.user.id
    };

    const memory = new DiningMemory(memoryData);
    await memory.save();
    
    await memory.populate('restaurant', 'name cuisine address');
    res.status(201).json(memory);
  } catch (error) {
    res.status(500).json({ message: 'Error creating memory', error });
  }
});

// Like memory
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const memory = await DiningMemory.findById(req.params.id);
    if (!memory) {
      return res.status(404).json({ message: 'Memory not found' });
    }

    const isLiked = memory.likes.includes(req.user.id);
    
    if (isLiked) {
      memory.likes.pull(req.user.id);
    } else {
      memory.likes.push(req.user.id);
    }

    await memory.save();
    res.json({ message: isLiked ? 'Unliked' : 'Liked' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating like', error });
  }
});

module.exports = router;
