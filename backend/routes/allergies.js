const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// Get user's allergy profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('allergies dietaryRestrictions');
    res.json({ 
      allergies: user.allergies || [],
      dietaryRestrictions: user.dietaryRestrictions || []
    });
  } catch (error) {
    console.error('Get allergy profile error:', error);
    res.status(500).json({ message: 'Error fetching allergy profile' });
  }
});

// Update user's allergy profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { allergies, dietaryRestrictions } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        allergies: allergies || [],
        dietaryRestrictions: dietaryRestrictions || []
      },
      { new: true }
    ).select('allergies dietaryRestrictions');

    res.json({ 
      message: 'Allergy profile updated',
      allergies: user.allergies,
      dietaryRestrictions: user.dietaryRestrictions
    });
  } catch (error) {
    console.error('Update allergy profile error:', error);
    res.status(500).json({ message: 'Error updating allergy profile' });
  }
});

// Check food item for allergens
router.post('/check', authMiddleware, async (req, res) => {
  try {
    const { ingredients, dishName } = req.body;
    const user = await User.findById(req.user.id).select('allergies dietaryRestrictions');
    
    const userAllergies = user.allergies || [];
    const userRestrictions = user.dietaryRestrictions || [];
    
    const alerts = [];
    const warnings = [];

    // Check for allergens in ingredients
    if (ingredients && Array.isArray(ingredients)) {
      ingredients.forEach(ingredient => {
        const lowerIngredient = ingredient.toLowerCase();
        
        // Check for allergies
        userAllergies.forEach(allergy => {
          if (lowerIngredient.includes(allergy.toLowerCase())) {
            alerts.push({
              type: 'allergy',
              allergen: allergy,
              ingredient: ingredient,
              severity: 'high',
              message: `Contains ${allergy} - AVOID`
            });
          }
        });

        // Check for dietary restrictions
        userRestrictions.forEach(restriction => {
          const restrictionLower = restriction.toLowerCase();
          if (
            (restrictionLower === 'vegetarian' && ['meat', 'chicken', 'beef', 'pork', 'fish'].some(meat => lowerIngredient.includes(meat))) ||
            (restrictionLower === 'vegan' && ['meat', 'chicken', 'beef', 'pork', 'fish', 'dairy', 'milk', 'cheese', 'butter', 'egg'].some(animal => lowerIngredient.includes(animal))) ||
            (restrictionLower === 'gluten-free' && ['wheat', 'gluten', 'flour'].some(gluten => lowerIngredient.includes(gluten))) ||
            (restrictionLower === 'dairy-free' && ['milk', 'cheese', 'butter', 'cream', 'yogurt'].some(dairy => lowerIngredient.includes(dairy)))
          ) {
            warnings.push({
              type: 'dietary_restriction',
              restriction: restriction,
              ingredient: ingredient,
              severity: 'medium',
              message: `Contains ${ingredient} - May conflict with ${restriction} diet`
            });
          }
        });
      });
    }

    const isSafe = alerts.length === 0;
    const hasWarnings = warnings.length > 0;

    res.json({
      dishName,
      isSafe,
      hasWarnings,
      alerts,
      warnings,
      recommendation: isSafe ? 
        (hasWarnings ? 'Proceed with caution' : 'Safe to consume') : 
        'NOT RECOMMENDED - Contains allergens'
    });
  } catch (error) {
    console.error('Allergy check error:', error);
    res.status(500).json({ message: 'Error checking for allergens' });
  }
});

// Get common allergens list
router.get('/common', async (req, res) => {
  try {
    const commonAllergens = [
      'Milk', 'Eggs', 'Fish', 'Shellfish', 'Tree nuts', 'Peanuts', 
      'Wheat', 'Soybeans', 'Sesame', 'Mustard', 'Celery', 'Lupin'
    ];

    const dietaryRestrictions = [
      'Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'Nut-free', 
      'Keto', 'Paleo', 'Low-sodium', 'Sugar-free'
    ];

    res.json({ commonAllergens, dietaryRestrictions });
  } catch (error) {
    console.error('Get common allergens error:', error);
    res.status(500).json({ message: 'Error fetching common allergens' });
  }
});

// Report allergen in restaurant dish
router.post('/report', authMiddleware, async (req, res) => {
  try {
    const { restaurantId, dishName, allergen, description } = req.body;
    
    // In a real app, you'd save this to a reports collection
    // For now, we'll just acknowledge the report
    
    res.json({ 
      message: 'Allergen report submitted successfully',
      reportId: Date.now().toString(),
      status: 'pending_review'
    });
  } catch (error) {
    console.error('Report allergen error:', error);
    res.status(500).json({ message: 'Error submitting allergen report' });
  }
});

// Get allergy-friendly restaurants
router.get('/restaurants', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('allergies dietaryRestrictions location');
    const userAllergies = user.allergies || [];
    const userRestrictions = user.dietaryRestrictions || [];

    // Find restaurants that cater to user's dietary needs
    const restaurants = await User.find({
      userType: 'restaurant',
      $or: [
        { 'restaurantProfile.specialDiets': { $in: userRestrictions } },
        { 'restaurantProfile.allergenFree': { $in: userAllergies } }
      ]
    }).select('name restaurantProfile location profilePicture');

    res.json({ restaurants });
  } catch (error) {
    console.error('Get allergy-friendly restaurants error:', error);
    res.status(500).json({ message: 'Error fetching allergy-friendly restaurants' });
  }
});

module.exports = router;
