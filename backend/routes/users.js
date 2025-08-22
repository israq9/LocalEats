const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const authMiddleware = require('../middlewares/authMiddleware');

// Get user profile (current user)
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('followers following tasteBuddies', 'name profilePicture')
      .populate('favoriteRestaurants', 'name cuisine rating');
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile', error });
  }
});

// Search users by name/email (for starting chats)
router.get('/search', authMiddleware, async (req, res) => {
  try {
    const { q } = req.query;
    const currentUserId = req.user?.id;
    console.log('[Users/Search] query=', q, 'by user=', currentUserId);
    if (!q || !q.trim()) return res.json([]);
    const regex = new RegExp(q.trim(), 'i');
    const users = await User.find({
      _id: { $ne: currentUserId },
      $or: [
        { name: regex },
        { email: regex },
      ],
    }).select('name profilePicture userType isInfluencer');

    console.log('[Users/Search] found=', users.length);
    res.json(users);
  } catch (error) {
    console.error('[Users/Search] error:', error?.message, error?.stack);
    res.status(500).json({ message: 'Error searching users', error: error?.message });
  }
});

// Update user profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const updates = req.body;
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating profile', error });
  }
});

// Follow/Unfollow user (existing path)
router.post('/follow/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const user = await User.findById(currentUserId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isFollowing = user.following.includes(userId);

    if (isFollowing) {
      // Unfollow
      user.following.pull(userId);
      targetUser.followers.pull(currentUserId);
    } else {
      // Follow
      user.following.push(userId);
      targetUser.followers.push(currentUserId);
    }

    await user.save();
    await targetUser.save();

    res.json({ message: isFollowing ? 'Unfollowed' : 'Followed', isFollowing: !isFollowing });
  } catch (error) {
    res.status(500).json({ message: 'Error following/unfollowing user', error });
  }
});

// Follow/Unfollow user (frontend-expected path: /:id/follow)
router.post('/:userId/follow', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const user = await User.findById(currentUserId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isFollowing = user.following.includes(userId);

    if (isFollowing) {
      user.following.pull(userId);
      targetUser.followers.pull(currentUserId);
    } else {
      user.following.push(userId);
      targetUser.followers.push(currentUserId);
    }

    await user.save();
    await targetUser.save();

    res.json({ message: isFollowing ? 'Unfollowed' : 'Followed', isFollowing: !isFollowing });
  } catch (error) {
    res.status(500).json({ message: 'Error following/unfollowing user', error });
  }
});

// Get food influencers
router.get('/influencers', async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const query = { isInfluencer: true };
    
    if (category) {
      query.influencerCategory = category;
    }

    const influencers = await User.find(query)
      .select('name profilePicture bio influencerCategory followers')
      .populate('followers', 'name')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ 'followers.length': -1 });

    res.json(influencers);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching influencers', error });
  }
});

// Send taste buddy request
router.post('/taste-buddy-request/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if request already exists
    const existingRequest = targetUser.tasteBuddyRequests.find(
      req => req.from.toString() === currentUserId
    );

    if (existingRequest) {
      return res.status(400).json({ message: 'Request already sent' });
    }

    targetUser.tasteBuddyRequests.push({
      from: currentUserId,
      status: 'pending'
    });

    await targetUser.save();
    res.json({ message: 'Taste buddy request sent' });
  } catch (error) {
    res.status(500).json({ message: 'Error sending taste buddy request', error });
  }
});

// Respond to taste buddy request
router.post('/taste-buddy-request/:requestId/:action', authMiddleware, async (req, res) => {
  try {
    const { requestId, action } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    const request = user.tasteBuddyRequests.id(requestId);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    request.status = action; // 'accepted' or 'declined'

    if (action === 'accepted') {
      // Add each other as taste buddies
      user.tasteBuddies.push(request.from);
      const requester = await User.findById(request.from);
      requester.tasteBuddies.push(userId);
      await requester.save();
    }

    await user.save();
    res.json({ message: `Request ${action}` });
  } catch (error) {
    res.status(500).json({ message: 'Error responding to request', error });
  }
});

// Find potential taste buddies
router.get('/find-taste-buddies', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    // Find users with similar preferences
    const potentialBuddies = await User.find({
      _id: { $ne: req.user.id, $nin: user.tasteBuddies },
      $or: [
        { dietaryPreferences: { $in: user.dietaryPreferences } },
        { cuisinePreferences: { $in: user.cuisinePreferences } },
        { spiceLevel: user.spiceLevel }
      ]
    }).select('name profilePicture bio dietaryPreferences cuisinePreferences location');

    res.json(potentialBuddies);
  } catch (error) {
    res.status(500).json({ message: 'Error finding taste buddies', error });
  }
});

// Update notification settings
router.put('/notifications', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { notificationSettings: req.body },
      { new: true }
    );
    res.json(user.notificationSettings);
  } catch (error) {
    res.status(500).json({ message: 'Error updating notifications', error });
  }
});

// Admin: Get all users
router.get('/admin/all', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { page = 1, limit = 20, userType, verified } = req.query;
    const query = {};
    
    if (userType) query.userType = userType;
    if (verified !== undefined) query.verified = verified === 'true';

    const users = await User.find(query)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({ users, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error });
  }
});

// Admin: Verify/Unverify user as influencer
router.put('/admin/verify/:userId', authMiddleware, async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (admin.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { isInfluencer, verified } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isInfluencer, verified },
      { new: true }
    ).select('-password');

    res.json({ message: 'User verification updated', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating verification', error });
  }
});

// Admin: Suspend/Unsuspend user
router.put('/admin/suspend/:userId', authMiddleware, async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (admin.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { suspended, suspensionReason } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { 
        'accountStatus.suspended': suspended,
        'accountStatus.suspensionReason': suspensionReason || null
      },
      { new: true }
    ).select('-password');

    res.json({ message: 'User suspension status updated', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating suspension', error });
  }
});

// Admin: Get platform statistics
router.get('/admin/stats', authMiddleware, async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (admin.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const totalUsers = await User.countDocuments();
    const totalFoodies = await User.countDocuments({ userType: 'foodie' });
    const totalRestaurants = await User.countDocuments({ userType: 'restaurant' });
    const totalInfluencers = await User.countDocuments({ isInfluencer: true });
    const verifiedUsers = await User.countDocuments({ verified: true });

    res.json({
      totalUsers,
      totalFoodies,
      totalRestaurants,
      totalInfluencers,
      verifiedUsers
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching stats', error });
  }
});

// Get suggested users to follow
router.get('/suggestions', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const followingIds = user.following || [];
    followingIds.push(req.user.id);

    const suggestions = await User.find({
      _id: { $nin: followingIds },
      userType: { $in: ['foodie', 'restaurant'] }
    })
    .select('name profilePicture bio userType isInfluencer followers')
    .limit(10)
    .sort({ 'followers.length': -1 });

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching suggestions', error });
  }
});

// List restaurants (frontend uses /api/users/restaurants)
router.get('/restaurants', async (req, res) => {
  try {
    const { cuisine, location, priceRange, rating } = req.query;
    const query = {};
    if (cuisine) query.cuisine = { $in: cuisine.split(',') };
    if (location) query['address.city'] = new RegExp(location, 'i');
    if (priceRange) query.priceRange = priceRange;
    if (rating) query.rating = { $gte: parseFloat(rating) };

    const restaurants = await Restaurant.find(query)
      .select('name profilePicture cuisine rating address')
      .sort({ rating: -1 });
    res.json({ restaurants });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching restaurants', error });
  }
});

// Get user by ID (frontend-expected)
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    // If id is not a valid ObjectId, this route should not handle it
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = await User.findById(id)
      .select('-password')
      .populate('followers following', 'name profilePicture');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user', error });
  }
});

module.exports = router;
