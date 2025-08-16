// models/Post.js
const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: {
    text: { type: String, maxlength: 2000 },
    images: [{ type: String }],
    video: { type: String },
    location: {
      name: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number }
      }
    }
  },
  
  postType: {
    type: String,
    enum: ['food_photo', 'recipe', 'review', 'memory', 'challenge', 'contest_entry', 'general'],
    default: 'general'
  },
  
  // Food specific data
  foodData: {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    dishName: { type: String },
    cuisine: { type: String },
    rating: { type: Number, min: 1, max: 5 },
    price: { type: Number },
    allergens: [{ type: String }],
    dietaryInfo: [{ type: String }],
    spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra-hot'] }
  },
  
  // Recipe data (if post is a recipe)
  recipeData: {
    title: { type: String },
    ingredients: [{
      name: { type: String },
      quantity: { type: String },
      unit: { type: String }
    }],
    instructions: [{ type: String }],
    cookingTime: { type: Number }, // in minutes
    servings: { type: Number },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
    tags: [{ type: String }]
  },
  
  // Challenge/Contest data
  challengeData: {
    challengeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge' },
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest' }
  },
  
  // Engagement
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 500 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replies: [{
      author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      text: { type: String, required: true, maxlength: 300 },
      createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
  }],
  
  shares: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    sharedAt: { type: Date, default: Date.now }
  }],
  
  // Visibility and status
  visibility: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
  isActive: { type: Boolean, default: true },
  reportedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  
  // Analytics
  views: { type: Number, default: 0 },
  engagement: {
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 }
  }
}, { timestamps: true });

const Post = mongoose.model('Post', PostSchema);

module.exports = Post;
