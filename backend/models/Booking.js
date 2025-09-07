// models/Booking.js
const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  
  bookingDetails: {
    date: { type: Date, required: true },
    time: { type: String, required: true }, // Format: "HH:MM"
    partySize: { type: Number, required: true, min: 1 },
    duration: { type: Number, default: 120 }, // minutes
    specialRequests: { type: String },
    occasion: { type: String, enum: ['birthday', 'anniversary', 'business', 'date', 'family', 'other'] }
  },
  
  contactInfo: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true }
  },
  
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show'], 
    default: 'pending' 
  },
  
  confirmationCode: { type: String, unique: true },
  
  // Allergy and dietary information
  allergyInfo: [{
    guestName: { type: String },
    allergies: [{ type: String }],
    dietaryRestrictions: [{ type: String }]
  }],
  
  // Payment and pricing
  pricing: {
    basePrice: { type: Number, default: 0 },
    taxes: { type: Number, default: 0 },
    fees: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  
  // Communication
  messages: [{
    from: { type: String, enum: ['user', 'restaurant'] },
    message: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],
  
  // Review after dining
  review: {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String },
    photos: [{ type: String }],
    reviewDate: { type: Date }
  }
}, { timestamps: true });

// Generate unique confirmation code
BookingSchema.pre('save', function(next) {
  if (!this.confirmationCode) {
    this.confirmationCode = 'BK' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substr(2, 4).toUpperCase();
  }
  next();
});

const Booking = mongoose.model('Booking', BookingSchema);

module.exports = Booking;
