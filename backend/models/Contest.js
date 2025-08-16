// models/Contest.js
const mongoose = require('mongoose');

const ContestSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  theme: { type: String }, // e.g., "Best Burger Photo", "Exotic Cuisine"
  
  contestType: { type: String, enum: ['photo', 'recipe', 'review'], required: true },
  
  duration: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    votingEndDate: { type: Date }
  },
  
  rules: [{ type: String }],
  
  prizes: [{
    position: { type: Number }, // 1st, 2nd, 3rd place
    description: { type: String },
    value: { type: String },
    sponsor: { type: String }
  }],
  
  entries: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: {
      photos: [{ type: String }],
      recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
      review: { type: String },
      title: { type: String },
      description: { type: String }
    },
    votes: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      votedAt: { type: Date, default: Date.now }
    }],
    voteCount: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now }
  }],
  
  judges: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  
  judgeScores: [{
    entry: { type: mongoose.Schema.Types.ObjectId },
    judge: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    scores: {
      creativity: { type: Number, min: 1, max: 10 },
      presentation: { type: Number, min: 1, max: 10 },
      originality: { type: Number, min: 1, max: 10 }
    },
    totalScore: { type: Number },
    feedback: { type: String }
  }],
  
  winners: [{
    position: { type: Number },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    entry: { type: mongoose.Schema.Types.ObjectId },
    score: { type: Number }
  }],
  
  status: { type: String, enum: ['upcoming', 'active', 'voting', 'judging', 'completed'], default: 'upcoming' },
  
  sponsor: {
    name: { type: String },
    logo: { type: String },
    website: { type: String }
  },
  
  maxEntries: { type: Number },
  entryFee: { type: Number, default: 0 },
  
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

const Contest = mongoose.model('Contest', ContestSchema);

module.exports = Contest;
