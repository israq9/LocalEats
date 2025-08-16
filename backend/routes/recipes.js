const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// Get all recipes with filtering
router.get('/', async (req, res) => {
  try {
    const { cuisine, difficulty, dietaryTags, allergens } = req.query;
    let query = { isPublic: true };
    
    if (cuisine) query.cuisine = cuisine;
    if (difficulty) query['cookingInfo.difficulty'] = difficulty;
    if (dietaryTags) query.dietaryTags = { $in: dietaryTags.split(',') };
    if (allergens) query.allergens = { $nin: allergens.split(',') };

    const recipes = await Recipe.find(query)
      .populate('author', 'name profilePicture isInfluencer')
      .sort({ createdAt: -1 });

    res.json(recipes);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching recipes', error });
  }
});

// Create new recipe
router.post('/', authMiddleware, async (req, res) => {
  try {
    const recipeData = {
      ...req.body,
      author: req.user.id
    };

    const recipe = new Recipe(recipeData);
    await recipe.save();
    
    await recipe.populate('author', 'name profilePicture');
    res.status(201).json(recipe);
  } catch (error) {
    res.status(500).json({ message: 'Error creating recipe', error });
  }
});

// Like/Unlike recipe
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    const isLiked = recipe.likes.includes(req.user.id);
    
    if (isLiked) {
      recipe.likes.pull(req.user.id);
    } else {
      recipe.likes.push(req.user.id);
    }

    await recipe.save();
    res.json({ message: isLiked ? 'Unliked' : 'Liked', isLiked: !isLiked });
  } catch (error) {
    res.status(500).json({ message: 'Error updating like', error });
  }
});

// Save/Unsave recipe
router.post('/:id/save', authMiddleware, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    const isSaved = recipe.saves.includes(req.user.id);
    
    if (isSaved) {
      recipe.saves.pull(req.user.id);
    } else {
      recipe.saves.push(req.user.id);
    }

    await recipe.save();
    res.json({ message: isSaved ? 'Unsaved' : 'Saved', isSaved: !isSaved });
  } catch (error) {
    res.status(500).json({ message: 'Error updating save', error });
  }
});

// Request recipe swap
router.post('/:id/swap-request', authMiddleware, async (req, res) => {
  try {
    const { offeredRecipeId, message } = req.body;
    const recipe = await Recipe.findById(req.params.id);
    
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    recipe.swapRequests.push({
      from: req.user.id,
      offeredRecipe: offeredRecipeId,
      message,
      status: 'pending'
    });

    await recipe.save();
    res.json({ message: 'Swap request sent' });
  } catch (error) {
    res.status(500).json({ message: 'Error sending swap request', error });
  }
});

module.exports = router;
