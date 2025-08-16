// models/Challenge.js
const mongoose = require('mongoose');

const ChallengeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['cuisine-explorer', 'healthy-eating', 'local-discovery', 'social-dining', 'cooking', 'review-master'],
    required: true 
  },
  
  challengeType: { type: String, enum: ['individual', 'group', 'community'], default: 'individual' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  
  requirements: [{
    type: { type: String, enum: ['visit-restaurant', 'try-cuisine', 'post-review', 'share-recipe', 'dine-with-buddy'] },
    target: { type: String }, // e.g., "italian", "5 restaurants", etc.
    count: { type: Number, default: 1 }
  }],
  
  rewards: {
    points: { type: Number, default: 0 },
    badge: { type: String },
    discount: {
      restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      percentage: { type: Number }
    }
  },
  
  duration: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    progress: [{
      requirement: { type: String },
      completed: { type: Boolean, default: false },
      completedAt: { type: Date },
      proof: { type: String } // URL to photo or post
    }],
    status: { type: String, enum: ['active', 'completed', 'failed'], default: 'active' },
    completedAt: { type: Date }
  }],
  
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
  maxParticipants: { type: Number },
  
  leaderboard: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    score: { type: Number, default: 0 },
    completionTime: { type: Date }
  }]
}, { timestamps: true });

const Challenge = mongoose.model('Challenge', ChallengeSchema);

module.exports = Challenge;
