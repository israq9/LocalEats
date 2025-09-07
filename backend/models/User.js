// models/User.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  userType: { type: String, enum: ['foodie', 'restaurant', 'admin'], default: 'foodie' },
  
  // Role approval system
  requestedRole: { type: String, enum: ['foodie', 'restaurant', 'admin'] },
  roleApproved: { type: Boolean, default: true }, // true for foodie, false for others until approved
  roleApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  roleApprovedAt: { type: Date },
  roleRejectionReason: { type: String },
  
  // Profile Features
  bio: { type: String, maxlength: 500 },
  profilePicture: { type: String },
  coverPhoto: { type: String },
  location: {
    address: { type: String },
    city: { type: String },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  phone: { type: String },
  website: { type: String },
  
  // Restaurant specific fields
  restaurantDetails: {
    cuisine: [{ type: String }],
    priceRange: { type: String, enum: ['$', '$$', '$$$', '$$$$'] },
    openHours: {
      monday: { open: String, close: String, closed: Boolean },
      tuesday: { open: String, close: String, closed: Boolean },
      wednesday: { open: String, close: String, closed: Boolean },
      thursday: { open: String, close: String, closed: Boolean },
      friday: { open: String, close: String, closed: Boolean },
      saturday: { open: String, close: String, closed: Boolean },
      sunday: { open: String, close: String, closed: Boolean }
    },
    capacity: { type: Number },
    amenities: [{ type: String }],
    verified: { type: Boolean, default: false }
  },
  
  // Foodie specific fields
  foodieProfile: {
    favoriteRestaurants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    dietaryPreferences: [{
      type: String,
      enum: ['vegetarian', 'vegan', 'gluten-free', 'keto', 'paleo', 'halal', 'kosher', 'pescatarian']
    }],
    allergies: [{ type: String }],
    cuisinePreferences: [{ type: String }],
    spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra-hot'], default: 'medium' },
    foodieLevel: { type: Number, default: 1 },
    badges: [{ type: String }]
  },
  
  // Social Features
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isInfluencer: { type: Boolean, default: false },
  influencerCategory: { type: String, enum: ['chef', 'food-blogger', 'restaurant-critic', 'home-cook'] },
  verified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verificationDate: { type: Date },
  
  // Taste Buddy Features
  tasteBuddies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tasteBuddyRequests: [{
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Challenge & Contest Features
  challengesCompleted: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Challenge' }],
  contestsWon: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Contest' }],
  points: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  achievements: [{
    name: { type: String },
    description: { type: String },
    icon: { type: String },
    earnedAt: { type: Date, default: Date.now }
  }],
  
  // Activity & Stats
  stats: {
    postsCount: { type: Number, default: 0 },
    recipesShared: { type: Number, default: 0 },
    restaurantsVisited: { type: Number, default: 0 },
    challengesCompleted: { type: Number, default: 0 },
    contestsWon: { type: Number, default: 0 }
  },
  
  // Preferences & Settings
  notificationSettings: {
    allergyAlerts: { type: Boolean, default: true },
    challengeUpdates: { type: Boolean, default: true },
    contestAnnouncements: { type: Boolean, default: true },
    tasteBuddyActivity: { type: Boolean, default: true },
    bookingReminders: { type: Boolean, default: true },
    newFollowers: { type: Boolean, default: true },
    messages: { type: Boolean, default: true }
  },
  
  privacySettings: {
    profileVisibility: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
    showLocation: { type: Boolean, default: true },
    showAllergies: { type: Boolean, default: true },
    allowMessages: { type: String, enum: ['everyone', 'friends', 'none'], default: 'everyone' }
  },
  
  // Account status
  isActive: { type: Boolean, default: true },
  lastActive: { type: Date, default: Date.now },
  accountStatus: { type: String, enum: ['active', 'suspended', 'banned'], default: 'active' },
  
  // Suspension details
  suspensionReason: { type: String },
  suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  suspendedAt: { type: Date },
  reactivationDate: { type: Date }
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);

module.exports = User;
