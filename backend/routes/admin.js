// routes/admin.js - Admin routes for role management
const express = require('express');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// Middleware to check if user is admin
const adminMiddleware = (req, res, next) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ 
      message: 'Access denied. Admin privileges required.' 
    });
  }
  next();
};

// Get all users (admin only)
router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, userType, search, pendingApproval, accountStatus, verified, location } = req.query;
    const query = {};

    // Filter by user type if provided
    if (userType && ['foodie', 'restaurant', 'admin'].includes(userType)) {
      query.userType = userType;
    }

    // Filter by account status if provided
    if (accountStatus && ['active', 'suspended', 'banned'].includes(accountStatus)) {
      query.accountStatus = accountStatus;
    }

    // Filter by verification status if provided
    if (verified !== undefined) {
      query.verified = verified === 'true';
    }

    // Filter for pending role approvals
    if (pendingApproval === 'true') {
      query.roleApproved = false;
      query.requestedRole = { $ne: 'foodie' };
    }

    // Enhanced search by multiple criteria
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { 'location.city': { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by location if provided
    if (location) {
      query.$or = query.$or || [];
      query.$or.push(
        { 'location.city': { $regex: location, $options: 'i' } },
        { 'location.address': { $regex: location, $options: 'i' } }
      );
    }

    const users = await User.find(query)
      .select('-password')
      .populate('roleApprovedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user by ID (admin only)
router.get('/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user role (admin only)
router.put('/users/:id/role', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userType } = req.body;
    const userId = req.params.id;

    // Validate user type
    if (!['foodie', 'restaurant', 'admin'].includes(userType)) {
      return res.status(400).json({ 
        message: 'Invalid user type. Must be foodie, restaurant, or admin.' 
      });
    }

    // Prevent admin from changing their own role
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot change your own role.' 
      });
    }

    // Prevent creating multiple admins (optional security measure)
    if (userType === 'admin') {
      const existingAdmins = await User.countDocuments({ userType: 'admin' });
      if (existingAdmins >= 1) {
        return res.status(400).json({ 
          message: 'Only one admin user is allowed.' 
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        userType,
        roleApproved: true,
        roleApprovedBy: req.user.id,
        roleApprovedAt: new Date(),
        requestedRole: userType
      },
      { new: true }
    ).select('-password').populate('roleApprovedBy', 'name email');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: 'User role updated successfully',
      user 
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve user role request (admin only)
router.put('/users/:id/approve-role', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const userId = req.params.id;

    // Prevent admin from approving their own role
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot approve your own role.' 
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.roleApproved) {
      return res.status(400).json({ 
        message: 'User role is already approved.' 
      });
    }

    if (!user.requestedRole || user.requestedRole === 'foodie') {
      return res.status(400).json({ 
        message: 'No role approval request found.' 
      });
    }

    // Prevent creating multiple admins
    if (user.requestedRole === 'admin') {
      const existingAdmins = await User.countDocuments({ userType: 'admin' });
      if (existingAdmins >= 1) {
        return res.status(400).json({ 
          message: 'Only one admin user is allowed.' 
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { 
        userType: user.requestedRole,
        roleApproved: true,
        roleApprovedBy: req.user.id,
        roleApprovedAt: new Date(),
        roleRejectionReason: null
      },
      { new: true }
    ).select('-password').populate('roleApprovedBy', 'name email');

    res.json({ 
      message: 'User role approved successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Error approving user role:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject user role request (admin only)
router.put('/users/:id/reject-role', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;
    const userId = req.params.id;

    // Prevent admin from rejecting their own role
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot reject your own role.' 
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.roleApproved) {
      return res.status(400).json({ 
        message: 'User role is already approved.' 
      });
    }

    if (!user.requestedRole || user.requestedRole === 'foodie') {
      return res.status(400).json({ 
        message: 'No role approval request found.' 
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { 
        roleApproved: false,
        roleApprovedBy: req.user.id,
        roleApprovedAt: new Date(),
        roleRejectionReason: reason || 'Role request rejected by admin'
      },
      { new: true }
    ).select('-password').populate('roleApprovedBy', 'name email');

    res.json({ 
      message: 'User role request rejected',
      user: updatedUser
    });
  } catch (error) {
    console.error('Error rejecting user role:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user account status (admin only)
router.put('/users/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { accountStatus } = req.body;
    const userId = req.params.id;

    // Validate account status
    if (!['active', 'suspended', 'banned'].includes(accountStatus)) {
      return res.status(400).json({ 
        message: 'Invalid account status. Must be active, suspended, or banned.' 
      });
    }

    // Prevent admin from changing their own status
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot change your own account status.' 
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { accountStatus },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: 'User account status updated successfully',
      user 
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify user (admin only)
router.put('/users/:id/verify', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const userId = req.params.id;
    const { verified } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        verified: verified === true,
        verifiedBy: verified === true ? req.user.id : null,
        verificationDate: verified === true ? new Date() : null
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: `User ${verified ? 'verified' : 'unverified'} successfully`,
      user 
    });
  } catch (error) {
    console.error('Error updating user verification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get admin dashboard stats
router.get('/dashboard', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalFoodies = await User.countDocuments({ userType: 'foodie' });
    const totalRestaurants = await User.countDocuments({ userType: 'restaurant' });
    const totalAdmins = await User.countDocuments({ userType: 'admin' });
    const activeUsers = await User.countDocuments({ accountStatus: 'active' });
    const suspendedUsers = await User.countDocuments({ accountStatus: 'suspended' });
    const bannedUsers = await User.countDocuments({ accountStatus: 'banned' });
    const verifiedUsers = await User.countDocuments({ verified: true });

    // Pending role approvals
    const pendingRoleApprovals = await User.countDocuments({ 
      roleApproved: false,
      requestedRole: { $ne: 'foodie' }
    });

    // Recent users (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentUsers = await User.countDocuments({ 
      createdAt: { $gte: sevenDaysAgo } 
    });

    res.json({
      stats: {
        totalUsers,
        totalFoodies,
        totalRestaurants,
        totalAdmins,
        activeUsers,
        suspendedUsers,
        bannedUsers,
        verifiedUsers,
        pendingRoleApprovals,
        recentUsers
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get admin stats (for frontend AdminPanel.js)
router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalRestaurants = await Restaurant.countDocuments();
    const totalInfluencers = await User.countDocuments({ isInfluencer: true });
    const verifiedUsers = await User.countDocuments({ verified: true });
    const activeUsers = await User.countDocuments({ accountStatus: 'active' });
    const suspendedUsers = await User.countDocuments({ accountStatus: 'suspended' });

    res.json({
      stats: {
        totalUsers,
        totalRestaurants,
        totalInfluencers,
        verifiedUsers,
        activeUsers,
        suspendedUsers
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get admin reports (placeholder for now)
router.get('/reports', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    // For now, return empty reports array
    // In the future, this could include user reports, content reports, etc.
    res.json({
      reports: [],
      message: 'Reports feature coming soon'
    });
  } catch (error) {
    console.error('Error fetching admin reports:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify user endpoint (for frontend compatibility)
router.post('/verify-user', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId, isInfluencer } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        verified: true,
        isInfluencer: isInfluencer || false,
        verifiedBy: req.user.id,
        verificationDate: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: `User ${isInfluencer ? 'verified as influencer' : 'verified'} successfully`,
      user 
    });
  } catch (error) {
    console.error('Error verifying user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Suspend user endpoint (for frontend compatibility)
router.post('/suspend-user', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;

    // Prevent admin from suspending themselves
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot suspend your own account.' 
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        accountStatus: 'suspended',
        suspendedBy: req.user.id,
        suspendedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: 'User suspended successfully',
      user 
    });
  } catch (error) {
    console.error('Error suspending user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk update user status (admin only)
router.put('/users/bulk/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userIds, accountStatus } = req.body;

    // Validate input
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    if (!['active', 'suspended', 'banned'].includes(accountStatus)) {
      return res.status(400).json({ 
        message: 'Invalid account status. Must be active, suspended, or banned.' 
      });
    }

    // Prevent admin from changing their own status
    if (userIds.includes(req.user.id)) {
      return res.status(400).json({ 
        message: 'Cannot change your own account status in bulk operation.' 
      });
    }

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { accountStatus }
    );

    res.json({ 
      message: `Successfully updated ${result.modifiedCount} users`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk updating user status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk update user roles (admin only)
router.put('/users/bulk/role', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userIds, userType } = req.body;

    // Validate input
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    if (!['foodie', 'restaurant', 'admin'].includes(userType)) {
      return res.status(400).json({ 
        message: 'Invalid user type. Must be foodie, restaurant, or admin.' 
      });
    }

    // Prevent admin from changing their own role
    if (userIds.includes(req.user.id)) {
      return res.status(400).json({ 
        message: 'Cannot change your own role in bulk operation.' 
      });
    }

    // Prevent creating multiple admins
    if (userType === 'admin' && userIds.length > 1) {
      return res.status(400).json({ 
        message: 'Cannot assign admin role to multiple users at once.' 
      });
    }

    if (userType === 'admin') {
      const existingAdmins = await User.countDocuments({ userType: 'admin' });
      if (existingAdmins >= 1) {
        return res.status(400).json({ 
          message: 'Only one admin user is allowed.' 
        });
      }
    }

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { 
        userType,
        roleApproved: true,
        roleApprovedBy: req.user.id,
        roleApprovedAt: new Date(),
        requestedRole: userType
      }
    );

    res.json({ 
      message: `Successfully updated ${result.modifiedCount} users to ${userType}`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk updating user roles:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk verify users (admin only)
router.put('/users/bulk/verify', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userIds, verified } = req.body;

    // Validate input
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'User IDs array is required' });
    }

    const updateData = {
      verified: verified === true,
      verifiedBy: verified === true ? req.user.id : null,
      verificationDate: verified === true ? new Date() : null
    };

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      updateData
    );

    res.json({ 
      message: `Successfully ${verified ? 'verified' : 'unverified'} ${result.modifiedCount} users`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk updating user verification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Temporary suspension with auto-reactivation (admin only)
router.put('/users/:id/temporary-suspend', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { suspensionDays = 7, reason } = req.body;
    const userId = req.params.id;

    // Prevent admin from suspending themselves
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot suspend your own account.' 
      });
    }

    const reactivationDate = new Date();
    reactivationDate.setDate(reactivationDate.getDate() + suspensionDays);

    const user = await User.findByIdAndUpdate(
      userId,
      { 
        accountStatus: 'suspended',
        suspensionReason: reason || 'Temporary suspension by admin',
        suspendedBy: req.user.id,
        suspendedAt: new Date(),
        reactivationDate: reactivationDate
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: `User suspended for ${suspensionDays} days`,
      user,
      reactivationDate
    });
  } catch (error) {
    console.error('Error temporarily suspending user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Migrate restaurant users to restaurants database (admin only)
router.post('/migrate-restaurants', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    // Find all users with userType 'restaurant'
    const restaurantUsers = await User.find({ userType: 'restaurant' });
    
    if (restaurantUsers.length === 0) {
      return res.json({ 
        message: 'No restaurant users found to migrate',
        migratedCount: 0
      });
    }

    const migratedRestaurants = [];
    const migrationErrors = [];

    for (const user of restaurantUsers) {
      try {
        // Check if restaurant already exists for this user
        const existingRestaurant = await Restaurant.findOne({ owner: user._id });
        
        if (!existingRestaurant) {
          // Create new restaurant from user data
          const restaurantData = {
            name: user.restaurantDetails?.name || user.name,
            description: user.bio || '',
            cuisine: user.restaurantDetails?.cuisine || [],
            address: {
              street: user.location?.address || '',
              city: user.location?.city || '',
              state: user.location?.state || '',
              zipCode: user.location?.zipCode || '',
              coordinates: user.location?.coordinates || {}
            },
            contact: {
              phone: user.phone || '',
              email: user.email || '',
              website: user.website || ''
            },
            images: user.profilePicture ? [user.profilePicture] : [],
            priceRange: user.restaurantDetails?.priceRange || '$',
            acceptsReservations: true,
            bookingSettings: {
              advanceBookingDays: 30,
              minPartySize: 1,
              maxPartySize: user.restaurantDetails?.capacity || 20,
              bookingSlots: []
            },
            menu: [],
            reviews: [],
            owner: user._id,
            isVerified: user.verified || false
          };

          // Convert opening hours to booking slots if available
          if (user.restaurantDetails?.openHours) {
            const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            days.forEach(day => {
              const dayHours = user.restaurantDetails.openHours[day];
              if (dayHours && !dayHours.closed && dayHours.open && dayHours.close) {
                restaurantData.bookingSettings.bookingSlots.push({
                  day: day,
                  openTime: dayHours.open,
                  closeTime: dayHours.close,
                  slotDuration: 120
                });
              }
            });
          }

          const newRestaurant = new Restaurant(restaurantData);
          await newRestaurant.save();
          
          migratedRestaurants.push({
            userId: user._id,
            userName: user.name,
            restaurantId: newRestaurant._id,
            restaurantName: newRestaurant.name
          });
        } else {
          migratedRestaurants.push({
            userId: user._id,
            userName: user.name,
            restaurantId: existingRestaurant._id,
            restaurantName: existingRestaurant.name,
            status: 'already_exists'
          });
        }
      } catch (error) {
        migrationErrors.push({
          userId: user._id,
          userName: user.name,
          error: error.message
        });
      }
    }

    res.json({
      message: `Migration completed. ${migratedRestaurants.length} restaurants processed.`,
      migratedCount: migratedRestaurants.filter(r => !r.status).length,
      alreadyExisted: migratedRestaurants.filter(r => r.status === 'already_exists').length,
      migratedRestaurants,
      errors: migrationErrors
    });

  } catch (error) {
    console.error('Error migrating restaurants:', error);
    res.status(500).json({ message: 'Server error during migration' });
  }
});

// Get all restaurants (admin only)
router.get('/restaurants', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, verified, cuisine } = req.query;
    const query = {};

    // Filter by verification status
    if (verified !== undefined) {
      query.isVerified = verified === 'true';
    }

    // Filter by cuisine
    if (cuisine) {
      query.cuisine = { $in: [cuisine] };
    }

    // Search by name, description, or address
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'address.city': { $regex: search, $options: 'i' } },
        { 'address.street': { $regex: search, $options: 'i' } }
      ];
    }

    const restaurants = await Restaurant.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Restaurant.countDocuments(query);

    res.json({
      restaurants,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching restaurants:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update restaurant verification status (admin only)
router.put('/restaurants/:id/verify', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { verified } = req.body;
    const restaurantId = req.params.id;

    const restaurant = await Restaurant.findByIdAndUpdate(
      restaurantId,
      { isVerified: verified === true },
      { new: true }
    ).populate('owner', 'name email');

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    res.json({
      message: `Restaurant ${verified ? 'verified' : 'unverified'} successfully`,
      restaurant
    });
  } catch (error) {
    console.error('Error updating restaurant verification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get admin activity log
router.get('/activity-log', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    // This would require an AdminLog model - for now, we'll return recent user updates
    const recentUpdates = await User.find({
      $or: [
        { roleApprovedBy: { $exists: true } },
        { verifiedBy: { $exists: true } }
      ]
    })
    .select('name email userType accountStatus verified roleApprovedBy verifiedBy roleApprovedAt verificationDate')
    .populate('roleApprovedBy', 'name email')
    .populate('verifiedBy', 'name email')
    .sort({ updatedAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    res.json({
      activities: recentUpdates,
      currentPage: page,
      message: 'Recent admin activities (role approvals and verifications)'
    });
  } catch (error) {
    console.error('Error fetching admin activity log:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const userId = req.params.id;

    // Prevent admin from deleting themselves
    if (userId === req.user.id) {
      return res.status(400).json({ 
        message: 'Cannot delete your own account.' 
      });
    }

    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
