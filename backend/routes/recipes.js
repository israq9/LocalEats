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

    res.json({ recipes });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching recipes', error });
  }
});

// Create new recipe
router.post('/', authMiddleware, async (req, res) => {
  try {
    const body = req.body || {};

    // Normalize instructions: accept array of strings or array of objects
    let instructions = [];
    if (Array.isArray(body.instructions)) {
      if (body.instructions.length && typeof body.instructions[0] === 'string') {
        instructions = body.instructions
          .filter((s) => typeof s === 'string' && s.trim().length > 0)
          .map((s, idx) => ({ step: idx + 1, instruction: s.trim() }));
      } else {
        instructions = body.instructions;
      }
    }

    // Normalize ingredients: ensure objects with name/quantity/unit
    let ingredients = [];
    if (Array.isArray(body.ingredients)) {
      ingredients = body.ingredients.map((ing) => ({
        name: ing?.name,
        quantity: ing?.quantity,
        unit: ing?.unit,
        allergens: Array.isArray(ing?.allergens) ? ing.allergens : []
      }));
    }

    // Normalize cooking info: accept top-level fields or provided cookingInfo
    const toNum = (v) => (v === 0 || v === '0') ? 0 : (v ? Number(v) : undefined);
    const numOrUndef = (v) => {
      const n = toNum(v);
      return Number.isFinite(n) ? n : undefined;
    };
    const allowedDifficulties = ['easy', 'medium', 'hard'];
    const difficultyVal = allowedDifficulties.includes(body?.difficulty) ? body.difficulty : undefined;

    const cookingInfo = body.cookingInfo ? {
      prepTime: numOrUndef(body.cookingInfo.prepTime),
      cookTime: numOrUndef(body.cookingInfo.cookTime ?? body.cookingTime),
      totalTime: numOrUndef(body.cookingInfo.totalTime),
      servings: numOrUndef(body.cookingInfo.servings ?? body.servings),
      difficulty: body.cookingInfo.difficulty && allowedDifficulties.includes(body.cookingInfo.difficulty) ? body.cookingInfo.difficulty : difficultyVal,
      cuisine: body.cookingInfo.cuisine,
      mealType: body.cookingInfo.mealType,
    } : {
      cookTime: numOrUndef(body.cookingTime),
      servings: numOrUndef(body.servings),
      difficulty: difficultyVal,
    };

    // Tags: include provided tags and optionally the category
    const tags = Array.isArray(body.tags) ? [...body.tags] : [];
    if (body.category && !tags.includes(body.category)) tags.push(body.category);

    // Basic validation
    if (!body.title || !String(body.title).trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const nonEmptyIngredients = (ingredients || []).filter(
      (i) => i && String(i.name || '').trim() && String(i.quantity || '').trim()
    );
    if (nonEmptyIngredients.length === 0) {
      return res.status(400).json({ message: 'At least one ingredient with name and quantity is required' });
    }

    const nonEmptyInstructions = (instructions || []).filter(
      (ins) => ins && String(ins.instruction || '').trim()
    );
    if (nonEmptyInstructions.length === 0) {
      return res.status(400).json({ message: 'At least one instruction step is required' });
    }

    const recipeData = {
      title: body.title,
      description: body.description,
      author: req.user.id,
      ingredients: nonEmptyIngredients,
      instructions: nonEmptyInstructions,
      cookingInfo,
      nutritionInfo: body.nutritionInfo,
      dietaryTags: Array.isArray(body.dietaryTags) ? body.dietaryTags : [],
      allergens: Array.isArray(body.allergens) ? body.allergens : [],
      spiceLevel: body.spiceLevel,
      images: Array.isArray(body.images) ? body.images.filter((x) => typeof x === 'string') : [],
      video: body.video,
      tags,
      restaurant: body.restaurant,
      isRestaurantRecipe: body.isRestaurantRecipe,
      isPublic: body.isPublic !== undefined ? body.isPublic : true,
    };

    const recipe = new Recipe(recipeData);
    await recipe.save();

    await recipe.populate('author', 'name profilePicture');
    res.status(201).json({ recipe });
  } catch (error) {
    console.error('Error creating recipe:', error);
    if (error.name === 'ValidationError') {
      const details = Object.values(error.errors || {}).map(e => e.message);
      return res.status(400).json({ message: 'Validation error', details });
    }
    res.status(500).json({ message: 'Error creating recipe', error: error.message });
  }
});

// Get current user's recipes
router.get('/my-recipes', authMiddleware, async (req, res) => {
  try {
    const recipes = await Recipe.find({ author: req.user.id })
      .populate('author', 'name profilePicture')
      .sort({ createdAt: -1 });
    res.json({ recipes });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching my recipes', error });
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
