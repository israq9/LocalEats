// models/Restaurant.js
const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  cuisine: [{ type: String }],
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
  contact: {
    phone: { type: String },
    email: { type: String },
    website: { type: String }
  },
  images: [{ type: String }],
  rating: { type: Number, min: 0, max: 5, default: 0 },
  priceRange: { type: String, enum: ['$', '$$', '$$$', '$$$$'] },
  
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
  
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isVerified: { type: Boolean, default: false }
}, { timestamps: true });

const Restaurant = mongoose.model('Restaurant', RestaurantSchema);

module.exports = Restaurant;
