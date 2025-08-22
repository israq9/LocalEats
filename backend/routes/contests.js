const express = require('express');
const router = express.Router();
const Contest = require('../models/Contest');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// Get all contests
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};
    
    if (status) query.status = status;

    const contests = await Contest.find(query)
      .populate('createdBy', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.json({ contests });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching contests', error });
  }
});

// Submit contest entry
router.post('/:id/submit', authMiddleware, async (req, res) => {
  try {
    const { photos, recipe, review, title, description } = req.body;
    const contest = await Contest.findById(req.params.id);
    
    if (!contest) {
      return res.status(404).json({ message: 'Contest not found' });
    }

    if (contest.status !== 'active') {
      return res.status(400).json({ message: 'Contest is not active' });
    }

    // Check if user already submitted
    const existingEntry = contest.entries.find(
      entry => entry.user.toString() === req.user.id
    );

    if (existingEntry) {
      return res.status(400).json({ message: 'Already submitted to this contest' });
    }

    contest.entries.push({
      user: req.user.id,
      content: { photos, recipe, review, title, description }
    });

    await contest.save();
    res.json({ message: 'Entry submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting entry', error });
  }
});

// Frontend-expected: submit entry via /submit-entry with contestId in body
router.post('/submit-entry', authMiddleware, async (req, res) => {
  try {
    const { contestId, images = [], title, description } = req.body;
    const contest = await Contest.findById(contestId);

    if (!contest) {
      return res.status(404).json({ message: 'Contest not found' });
    }

    if (contest.status !== 'active') {
      return res.status(400).json({ message: 'Contest is not active' });
    }

    const existingEntry = contest.entries.find(
      entry => entry.user.toString() === req.user.id
    );
    if (existingEntry) {
      return res.status(400).json({ message: 'Already submitted to this contest' });
    }

    contest.entries.push({
      user: req.user.id,
      content: { photos: images, title, description }
    });

    await contest.save();
    res.json({ message: 'Entry submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting entry', error });
  }
});

// Frontend-expected: list my entries
router.get('/my-entries', authMiddleware, async (req, res) => {
  try {
    const contests = await Contest.find({ 'entries.user': req.user.id });
    const entries = [];
    contests.forEach(contest => {
      contest.entries.forEach(entry => {
        if (entry.user.toString() === req.user.id) {
          entries.push({
            _id: entry._id,
            contestId: contest._id,
            title: entry.content?.title,
            description: entry.content?.description,
            images: entry.content?.photos || [],
            votes: entry.voteCount || 0,
            status: entry.status || contest.status,
            submittedAt: entry.submittedAt || entry.createdAt || contest.createdAt
          });
        }
      });
    });

    res.json({ entries });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching my entries', error });
  }
});

// Vote for contest entry
router.post('/:contestId/entries/:entryId/vote', authMiddleware, async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.contestId);
    const entry = contest.entries.id(req.params.entryId);
    
    if (!entry) {
      return res.status(404).json({ message: 'Entry not found' });
    }

    // Check if user already voted
    const hasVoted = entry.votes.some(vote => vote.user.toString() === req.user.id);
    
    if (hasVoted) {
      return res.status(400).json({ message: 'Already voted for this entry' });
    }

    entry.votes.push({ user: req.user.id });
    entry.voteCount = entry.votes.length;

    await contest.save();
    res.json({ message: 'Vote cast successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error casting vote', error });
  }
});

module.exports = router;
