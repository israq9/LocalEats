const express = require('express');
const router = express.Router();
const Challenge = require('../models/Challenge');
const Recipe = require('../models/Recipe');
const DiningMemory = require('../models/DiningMemory');
const Contest = require('../models/Contest');
const Post = require('../models/Post');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// Get unified feed with challenges, recipes, memories, contests, and posts
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Fetch different content types
    const [challenges, recipes, diningMemories, contests, posts] = await Promise.all([
      Challenge.find({ isActive: true })
        .populate('createdBy', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(5),
      
      Recipe.find({ isPublic: true })
        .populate('author', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(5),
      
      DiningMemory.find({ isPrivate: false })
        .populate('user', 'name profilePicture')
        .populate('restaurant', 'name address')
        .sort({ createdAt: -1 })
        .limit(5),
      
      Contest.find({ status: { $in: ['active', 'upcoming'] } })
        .populate('createdBy', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(5),
      
      Post.find({ visibility: 'public', isActive: true })
        .populate('author', 'name profilePicture')
        .populate('foodData.restaurant', 'name')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    // Transform data to unified format
    const feedItems = [];

    // Add challenges
    challenges.forEach(challenge => {
      feedItems.push({
        _id: challenge._id,
        type: 'challenge',
        title: challenge.title,
        description: challenge.description,
        author: challenge.createdBy,
        category: challenge.category,
        difficulty: challenge.difficulty,
        rewards: challenge.rewards,
        participants: challenge.participants?.length || 0,
        createdAt: challenge.createdAt,
        data: challenge
      });
    });

    // Add recipes
    recipes.forEach(recipe => {
      feedItems.push({
        _id: recipe._id,
        type: 'recipe',
        title: recipe.title,
        description: recipe.description,
        author: recipe.author,
        cuisine: recipe.cuisine,
        difficulty: recipe.difficulty,
        cookTime: recipe.cookTime,
        images: recipe.images,
        likes: recipe.likes?.length || 0,
        createdAt: recipe.createdAt,
        data: recipe
      });
    });

    // Add dining memories
    diningMemories.forEach(memory => {
      feedItems.push({
        _id: memory._id,
        type: 'dining_memory',
        title: `Dining Experience at ${memory.restaurant?.name || 'Restaurant'}`,
        description: memory.notes || `Had a ${memory.mood || 'great'} experience on ${memory.visitDate?.toDateString()}`,
        author: memory.user,
        restaurant: memory.restaurant,
        images: memory.photos,
        tags: memory.tags,
        likes: memory.likes?.length || 0,
        visitDate: memory.visitDate,
        occasion: memory.occasion,
        overallRating: memory.overallExperience?.rating,
        mood: memory.mood,
        createdAt: memory.createdAt,
        data: memory
      });
    });

    // Add contests
    contests.forEach(contest => {
      feedItems.push({
        _id: contest._id,
        type: 'contest',
        title: contest.title,
        description: contest.description,
        author: contest.createdBy,
        category: contest.category,
        prize: contest.prize,
        participants: contest.participants?.length || 0,
        endDate: contest.endDate,
        createdAt: contest.createdAt,
        data: contest
      });
    });

    // Add posts
    posts.forEach(post => {
      feedItems.push({
        _id: post._id,
        type: 'post',
        title: post.foodData?.dishName || post.recipeData?.title || 'Post',
        description: post.content?.text || 'Shared a post',
        author: post.author,
        restaurant: post.foodData?.restaurant,
        images: post.content?.images || [],
        likes: post.likes?.length || 0,
        comments: post.comments?.length || 0,
        postType: post.postType,
        rating: post.foodData?.rating,
        cuisine: post.foodData?.cuisine,
        location: post.content?.location,
        createdAt: post.createdAt,
        data: post
      });
    });

    // Sort all items by creation date
    feedItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Apply pagination
    const paginatedItems = feedItems.slice(skip, skip + parseInt(limit));

    res.json({
      feedItems: paginatedItems,
      totalItems: feedItems.length,
      currentPage: parseInt(page),
      totalPages: Math.ceil(feedItems.length / limit),
      hasMore: skip + parseInt(limit) < feedItems.length
    });
  } catch (error) {
    console.error('Error fetching feed:', error);
    res.status(500).json({ message: 'Error fetching feed', error: error.message });
  }
});

module.exports = router;
