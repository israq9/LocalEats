// models/DiningMemory.js
const mongoose = require('mongoose');

const DiningMemorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  
  visitDate: { type: Date, required: true },
  occasion: { type: String, enum: ['birthday', 'anniversary', 'date', 'business', 'family', 'friends', 'solo', 'other'] },
  
  diningCompanions: [{
    name: { type: String },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  
  dishesOrdered: [{
    name: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5 },
    notes: { type: String },
    price: { type: Number },
    wouldOrderAgain: { type: Boolean }
  }],
  
  overallExperience: {
    rating: { type: Number, min: 1, max: 5 },
    serviceRating: { type: Number, min: 1, max: 5 },
    ambianceRating: { type: Number, min: 1, max: 5 },
    valueRating: { type: Number, min: 1, max: 5 }
  },
  
  photos: [{ type: String }],
  notes: { type: String },
  
  mood: { type: String, enum: ['amazing', 'great', 'good', 'okay', 'disappointing'] },
  
  tags: [{ type: String }], // e.g., 'romantic', 'loud', 'kid-friendly'
  
  totalCost: { type: Number },
  
  wouldRecommend: { type: Boolean },
  wouldReturn: { type: Boolean },
  
  // Timeline features
  isPrivate: { type: Boolean, default: false },
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  
  // Social features
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    comment: { type: String },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const DiningMemory = mongoose.model('DiningMemory', DiningMemorySchema);

module.exports = DiningMemory;
