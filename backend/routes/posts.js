const express = require('express');
const Post = require('../models/Post');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// Create a new post
router.post('/', authMiddleware, async (req, res) => {
  try {
    const postData = {
      author: req.user.id,
      ...req.body
    };

    const post = new Post(postData);
    await post.save();
    
    // Populate author info
    await post.populate('author', 'name profilePicture userType isInfluencer');
    
    // Update user stats
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { 'stats.postsCount': 1 }
    });

    res.status(201).json({ post });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Error creating post' });
  }
});

// Get feed posts (posts from followed users)
router.get('/feed', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const followingIds = user.following || [];
    followingIds.push(req.user.id); // Include own posts

    const posts = await Post.find({
      author: { $in: followingIds },
      isActive: true
    })
    .populate('author', 'name profilePicture userType isInfluencer')
    .populate('comments.author', 'name profilePicture')
    .sort({ createdAt: -1 })
    .limit(20);

    res.json({ posts });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ message: 'Error fetching feed' });
  }
});

// Get posts by user
router.get('/user/:userId', async (req, res) => {
  try {
    const posts = await Post.find({
      author: req.params.userId,
      isActive: true
    })
    .populate('author', 'name profilePicture userType isInfluencer')
    .populate('comments.author', 'name profilePicture')
    .sort({ createdAt: -1 });

    res.json({ posts });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ message: 'Error fetching user posts' });
  }
});

// Like/Unlike a post
router.post('/:postId/like', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userIndex = post.likes.indexOf(req.user.id);
    
    if (userIndex > -1) {
      // Unlike
      post.likes.splice(userIndex, 1);
      post.engagement.likesCount = post.likes.length;
    } else {
      // Like
      post.likes.push(req.user.id);
      post.engagement.likesCount = post.likes.length;
    }

    await post.save();
    res.json({ likesCount: post.likes.length, liked: userIndex === -1 });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ message: 'Error liking post' });
  }
});

// Add comment to post
router.post('/:postId/comment', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = {
      author: req.user.id,
      text: req.body.text,
      createdAt: new Date()
    };

    post.comments.push(comment);
    post.engagement.commentsCount = post.comments.length;
    await post.save();

    // Populate the new comment's author
    await post.populate('comments.author', 'name profilePicture');
    const newComment = post.comments[post.comments.length - 1];

    res.json({ comment: newComment });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// Delete post
router.delete('/:postId', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user owns the post or is admin
    const user = await User.findById(req.user.id);
    if (post.author.toString() !== req.user.id && user.userType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await Post.findByIdAndDelete(req.params.postId);
    
    // Update user stats
    await User.findByIdAndUpdate(post.author, {
      $inc: { 'stats.postsCount': -1 }
    });

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Error deleting post' });
  }
});

// Get trending topics/hashtags
router.get('/trending', async (req, res) => {
  try {
    // This is a simplified version - in production you'd use aggregation pipeline
    const trends = [
      { tag: 'pizza', count: 45 },
      { tag: 'sushi', count: 32 },
      { tag: 'vegan', count: 28 },
      { tag: 'dessert', count: 24 },
      { tag: 'spicy', count: 19 },
    ];

    res.json({ trends });
  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({ message: 'Error fetching trending topics' });
  }
});

module.exports = router;
