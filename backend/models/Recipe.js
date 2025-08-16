// models/Recipe.js
const mongoose = require('mongoose');

const RecipeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  ingredients: [{
    name: { type: String, required: true },
    quantity: { type: String, required: true },
    unit: { type: String },
    allergens: [{ type: String }]
  }],
  
  instructions: [{
    step: { type: Number, required: true },
    instruction: { type: String, required: true },
    image: { type: String },
    duration: { type: Number } // minutes
  }],
  
  cookingInfo: {
    prepTime: { type: Number }, // minutes
    cookTime: { type: Number }, // minutes
    totalTime: { type: Number }, // minutes
    servings: { type: Number },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
    cuisine: { type: String },
    mealType: [{ type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'] }]
  },
  
  nutritionInfo: {
    calories: { type: Number },
    protein: { type: Number },
    carbs: { type: Number },
    fat: { type: Number },
    fiber: { type: Number }
  },
  
  dietaryTags: [{
    type: String,
    enum: ['vegetarian', 'vegan', 'gluten-free', 'keto', 'paleo', 'halal', 'kosher', 'dairy-free']
  }],
  
  allergens: [{ type: String }],
  spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra-hot'] },
  
  images: [{ type: String }],
  video: { type: String },
  
  // Social features
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  saves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  shares: { type: Number, default: 0 },
  
  reviews: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String },
    photos: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
  }],
  
  // Recipe swap features
  swapRequests: [{
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    offeredRecipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
    message: { type: String },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    createdAt: { type: Date, default: Date.now }
  }],
  
  isPublic: { type: Boolean, default: true },
  tags: [{ type: String }],
  
  // Restaurant connection
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
  isRestaurantRecipe: { type: Boolean, default: false }
}, { timestamps: true });

const Recipe = mongoose.model('Recipe', RecipeSchema);

module.exports = Recipe;
