const express = require('express');
const router = express.Router();
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// role guard
const requireRestaurantOrAdmin = (req, res, next) => {
  const role = req.user?.userType;
  if (role !== 'restaurant' && role !== 'admin') {
    return res.status(403).json({ message: 'Restaurant or admin role required' });
  }
  next();
};

// Get all active challenges
router.get('/', async (req, res) => {
  try {
    const { category, difficulty } = req.query;
    let query = { isActive: true };
    
    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;

    const challenges = await Challenge.find(query)
      .populate('createdBy', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.json({ challenges });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching challenges', error });
  }
});

// Create a challenge (restaurant/admin)
router.post('/', authMiddleware, requireRestaurantOrAdmin, async (req, res) => {
  try {
    const payload = req.body || {};
    const challenge = new Challenge({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      challengeType: payload.challengeType || 'individual',
      difficulty: payload.difficulty || 'medium',
      requirements: payload.requirements || [],
      rewards: payload.rewards || {},
      duration: payload.duration,
      createdBy: req.user.id,
      isActive: true,
      maxParticipants: payload.maxParticipants,
    });
    await challenge.save();
    res.status(201).json({ message: 'Challenge created', challenge });
  } catch (error) {
    res.status(500).json({ message: 'Error creating challenge', error });
  }
});

// Join a challenge
router.post('/:id/join', authMiddleware, async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    const alreadyJoined = challenge.participants.some(
      p => p.user.toString() === req.user.id
    );

    if (alreadyJoined) {
      return res.status(400).json({ message: 'Already joined this challenge' });
    }

    challenge.participants.push({
      user: req.user.id,
      progress: challenge.requirements.map(req => ({
        requirement: req.type,
        completed: false
      }))
    });

    await challenge.save();
    res.json({ message: 'Successfully joined challenge' });
  } catch (error) {
    res.status(500).json({ message: 'Error joining challenge', error });
  }
});

// Update challenge progress
router.post('/:id/progress', authMiddleware, async (req, res) => {
  try {
    const { requirementType, proof } = req.body;
    const challenge = await Challenge.findById(req.params.id);
    
    const participant = challenge.participants.find(
      p => p.user.toString() === req.user.id
    );

    if (!participant) {
      return res.status(400).json({ message: 'Not participating in this challenge' });
    }

    const progressItem = participant.progress.find(
      p => p.requirement === requirementType
    );

    if (progressItem) {
      progressItem.completed = true;
      progressItem.completedAt = new Date();
      progressItem.proof = proof;
    }

    // Check if all requirements completed
    const allCompleted = participant.progress.every(p => p.completed);
    if (allCompleted) {
      participant.status = 'completed';
      participant.completedAt = new Date();
      
      // Award points to user
      const user = await User.findById(req.user.id);
      user.points += challenge.rewards.points;
      user.challengesCompleted.push(challenge._id);
      await user.save();
    }

    await challenge.save();
    res.json({ message: 'Progress updated', completed: allCompleted });
  } catch (error) {
    res.status(500).json({ message: 'Error updating progress', error });
  }
});

// Get challenges the user has joined
router.get('/my-challenges', authMiddleware, async (req, res) => {
  try {
    const myChallenges = await Challenge.find({
      'participants.user': req.user.id
    })
      .populate('createdBy', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.json({ challenges: myChallenges });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching my challenges', error });
  }
});

module.exports = router;
