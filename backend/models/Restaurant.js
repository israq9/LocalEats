// models/Restaurant.js
const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
  // Authentication fields
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  
  // Basic restaurant information
  name: { type: String, required: true },
  description: { type: String },
  cuisine: [{ type: String }],
  
  // Address information
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  
  // Contact information
  contact: {
    phone: { type: String, required: true },
    email: { type: String }, // Public contact email (can be different from login email)
    website: { type: String }
  },
  
  // Restaurant details
  images: [{ type: String }],
  profilePicture: { type: String },
  coverPhoto: { type: String },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  priceRange: { type: String, enum: ['$', '$$', '$$$', '$$$$'] },
  
  // Operating hours
  openHours: {
    monday: { open: String, close: String, closed: { type: Boolean, default: false } },
    tuesday: { open: String, close: String, closed: { type: Boolean, default: false } },
    wednesday: { open: String, close: String, closed: { type: Boolean, default: false } },
    thursday: { open: String, close: String, closed: { type: Boolean, default: false } },
    friday: { open: String, close: String, closed: { type: Boolean, default: false } },
    saturday: { open: String, close: String, closed: { type: Boolean, default: false } },
    sunday: { open: String, close: String, closed: { type: Boolean, default: false } }
  },
  
  // Restaurant features
  capacity: { type: Number },
  amenities: [{ type: String }],
  
  // Booking Features
  acceptsReservations: { type: Boolean, default: true },
  bookingSettings: {
    advanceBookingDays: { type: Number, default: 30 },
    minPartySize: { type: Number, default: 1 },
    maxPartySize: { type: Number, default: 20 },
    bookingSlots: [{
      day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] },
      openTime: { type: String }, // Format: "HH:MM"
      closeTime: { type: String },
      slotDuration: { type: Number, default: 120 } // minutes
    }]
  },
  
  // Menu & Allergy Information
  menu: [{
    category: { type: String },
    items: [{
      name: { type: String, required: true },
      description: { type: String },
      price: { type: Number },
      allergens: [{ type: String }],
      dietaryTags: [{ type: String }],
      spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra-hot'] }
    }]
  }],
  
  // Reviews and Social
  reviews: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String },
    photos: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Verification and status
  isVerified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verificationDate: { type: Date },
  accountStatus: { type: String, enum: ['active', 'suspended', 'banned', 'pending'], default: 'pending' },
  
  // Account management
  isActive: { type: Boolean, default: true },
  lastActive: { type: Date, default: Date.now },
  
  // Suspension details
  suspensionReason: { type: String },
  suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  suspendedAt: { type: Date },
  reactivationDate: { type: Date },
  
  // Stats
  stats: {
    totalBookings: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 }
  },
  
  // Notification settings
  notificationSettings: {
    bookingAlerts: { type: Boolean, default: true },
    reviewAlerts: { type: Boolean, default: true },
    promotionalEmails: { type: Boolean, default: true }
  }
}, { timestamps: true });

const Restaurant = mongoose.model('Restaurant', RestaurantSchema);

module.exports = Restaurant;
