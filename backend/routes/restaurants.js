const express = require('express');
const router = express.Router();
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// Helper middleware to ensure user is a restaurant
const requireRestaurant = (req, res, next) => {
  if (req.user?.userType !== 'restaurant') {
    return res.status(403).json({ message: 'Restaurant role required' });
  }
  next();
};

// Get current user's restaurant (owner)
router.get('/owner/me', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.json({ restaurant: null });
    }
    res.json({ restaurant });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching restaurant', error });
  }
});

// Get current owner's restaurant menu
router.get('/owner/me/menu', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id }).select('menu');
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found for owner' });
    }
    res.json({ menu: restaurant.menu || [] });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching menu', error });
  }
});

// Update current user's restaurant menu
router.put('/owner/me/menu', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    const { menu } = req.body;
    let restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found for owner' });
    }
    restaurant.menu = Array.isArray(menu) ? menu : [];
    await restaurant.save();
    res.json({ message: 'Menu updated', restaurant });
  } catch (error) {
    res.status(500).json({ message: 'Error updating menu', error });
  }
});

// Get all restaurants with filtering
router.get('/', async (req, res) => {
  try {
    const { cuisine, location, priceRange, rating, allergyFriendly } = req.query;
    let query = {
      // Only show verified and active restaurants for booking
      isVerified: true,
      accountStatus: 'active',
      isActive: true
    };

    if (cuisine) query.cuisine = { $in: cuisine.split(',') };
    if (location) query['address.city'] = new RegExp(location, 'i');
    if (priceRange) query.priceRange = priceRange;
    if (rating) query.rating = { $gte: parseFloat(rating) };

    // Filter by allergy-friendly options
    if (allergyFriendly) {
      const allergies = allergyFriendly.split(',');
      query['menu.items.allergens'] = { $nin: allergies };
    }

    const restaurants = await Restaurant.find(query)
      .sort({ rating: -1 });

    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching restaurants', error });
  }
});

// Get restaurant by ID with allergy alerts
router.get('/:id', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('reviews.userId', 'name profilePicture');

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    // If user is authenticated, check for allergy alerts
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        
        if (user && user.allergies.length > 0) {
          // Check menu items for allergens
          const allergyAlerts = [];
          restaurant.menu.forEach(category => {
            category.items.forEach(item => {
              const hasAllergen = item.allergens.some(allergen => 
                user.allergies.includes(allergen)
              );
              if (hasAllergen) {
                allergyAlerts.push({
                  item: item.name,
                  allergens: item.allergens.filter(a => user.allergies.includes(a))
                });
              }
            });
          });
          
          restaurant._doc.allergyAlerts = allergyAlerts;
        }
      } catch (err) {
        // Token invalid, continue without allergy check
      }
    }

    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching restaurant', error });
  }
});

// Add restaurant to favorites
router.post('/:id/favorite', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const restaurantId = req.params.id;

    const isFavorite = user.favoriteRestaurants.includes(restaurantId);

    if (isFavorite) {
      user.favoriteRestaurants.pull(restaurantId);
    } else {
      user.favoriteRestaurants.push(restaurantId);
    }

    await user.save();
    res.json({ message: isFavorite ? 'Removed from favorites' : 'Added to favorites' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating favorites', error });
  }
});

// Add review to restaurant
router.post('/:id/review', authMiddleware, async (req, res) => {
  try {
    const { rating, comment, photos } = req.body;
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    restaurant.reviews.push({
      userId: req.user.id,
      rating,
      comment,
      photos: photos || []
    });

    // Update overall rating
    const totalRating = restaurant.reviews.reduce((sum, review) => sum + review.rating, 0);
    restaurant.rating = totalRating / restaurant.reviews.length;

    await restaurant.save();
    res.json({ message: 'Review added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding review', error });
  }
});

// Search restaurants by dietary preferences
router.get('/search/dietary', async (req, res) => {
  try {
    const { preferences } = req.query;
    const dietaryPrefs = preferences.split(',');

    const restaurants = await Restaurant.find({
      'menu.items.dietaryTags': { $in: dietaryPrefs }
    }).select('name cuisine rating priceRange address images');

    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: 'Error searching restaurants', error });
  }
});

// Get allergy-safe menu items
router.get('/:id/safe-menu', async (req, res) => {
  try {
    const { allergies } = req.query;
    const allergyList = allergies ? allergies.split(',') : [];
    
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const safeMenu = restaurant.menu.map(category => ({
      category: category.category,
      items: category.items.filter(item => 
        !item.allergens.some(allergen => allergyList.includes(allergen))
      )
    })).filter(category => category.items.length > 0);

    res.json(safeMenu);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching safe menu', error });
  }
});

// Development endpoint - Get all restaurants (including unverified)
router.get('/all', async (req, res) => {
  try {
    const restaurants = await Restaurant.find({})
      .populate('owner', 'name')
      .sort({ createdAt: -1 });

    res.json({
      restaurants,
      count: restaurants.length,
      verified: restaurants.filter(r => r.isVerified).length,
      active: restaurants.filter(r => r.accountStatus === 'active').length
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching all restaurants', error });
  }
});

module.exports = router;
