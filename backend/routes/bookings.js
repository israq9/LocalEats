const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const authMiddleware = require('../middlewares/authMiddleware');

// Ensure caller is a restaurant user
const requireRestaurant = (req, res, next) => {
  if (req.user?.userType !== 'restaurant') {
    return res.status(403).json({ message: 'Restaurant role required' });
  }
  next();
};

// Restaurant: list bookings for my restaurant
router.get('/restaurant/my-bookings', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    // Find the restaurant owned by this user
    const restaurant = await Restaurant.findOne({ owner: req.user.id }).select('_id name');
    if (!restaurant) {
      return res.json({ bookings: [] });
    }

    const { status, page = 1, limit = 10 } = req.query;
    const query = { restaurant: restaurant._id };
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('user', 'name email phone')
      .populate('restaurant', 'name address contact')
      .sort({ 'bookingDetails.date': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching restaurant bookings', error });
  }
});

// Restaurant: update a booking status
router.put('/restaurant/bookings/:id/status', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    const { status } = req.body; // expected values: pending|confirmed|cancelled|completed
    const booking = await Booking.findById(req.params.id).populate('restaurant');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Ensure this booking belongs to the restaurant owned by the user
    const restaurant = await Restaurant.findOne({ owner: req.user.id }).select('_id');
    if (!restaurant || booking.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    booking.status = status;
    await booking.save();
    res.json({ message: 'Booking status updated', booking });
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking status', error });
  }
});

// Restaurant: add a message to a booking
router.post('/restaurant/bookings/:id/message', authMiddleware, requireRestaurant, async (req, res) => {
  try {
    const { message } = req.body;
    const booking = await Booking.findById(req.params.id).populate('restaurant');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const restaurant = await Restaurant.findOne({ owner: req.user.id }).select('_id');
    if (!restaurant || booking.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    booking.messages.push({ from: 'restaurant', message, timestamp: new Date() });
    await booking.save();
    res.json({ message: 'Message added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding message', error });
  }
});

// Create new booking
router.post('/', authMiddleware, async (req, res) => {
  try {
    const bookingData = {
      ...req.body,
      user: req.user.id
    };

    // Ensure phone field is not empty
    if (!bookingData.contactInfo?.phone || bookingData.contactInfo.phone.trim() === '') {
      const user = await User.findById(req.user.id);
      bookingData.contactInfo = {
        ...bookingData.contactInfo,
        phone: user.phone || 'Not provided'
      };
    }

    // Check for allergy information and add alerts
    const user = await User.findById(req.user.id);
    if (user.allergies && user.allergies.length > 0) {
      bookingData.allergyInfo = [{
        guestName: user.name,
        allergies: user.allergies,
        dietaryRestrictions: user.dietaryPreferences || []
      }];
    }

    const booking = new Booking(bookingData);
    await booking.save();
    
    await booking.populate('restaurant', 'name address contact profilePicture');
    res.status(201).json({ booking });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ message: 'Error creating booking', error: error.message });
  }
});

// Get user bookings
router.get('/my-bookings', authMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { user: req.user.id };
    
    if (status) query.status = status;

    const bookings = await Booking.find(query)
      .populate('restaurant', 'name address contact profilePicture')
      .sort({ 'bookingDetails.date': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error });
  }
});

// Get booking by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('restaurant', 'name address contact profilePicture');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user owns this booking
    if (booking.user._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booking', error });
  }
});

// Update booking status
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    booking.status = status;
    await booking.save();

    res.json({ message: 'Booking status updated', booking });
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking', error });
  }
});

// Cancel booking (frontend-expected alias)
router.put('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.json({ message: 'Booking cancelled', booking });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling booking', error });
  }
});

// Add message to booking
router.post('/:id/message', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    booking.messages.push({
      from: 'user',
      message,
      timestamp: new Date()
    });

    await booking.save();
    res.json({ message: 'Message added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding message', error });
  }
});

// Add review after dining
router.post('/:id/review', authMiddleware, async (req, res) => {
  try {
    const { rating, comment, photos } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Can only review completed bookings' });
    }

    booking.review = {
      rating,
      comment,
      photos: photos || [],
      reviewDate: new Date()
    };

    await booking.save();

    // Also add review to restaurant
    const restaurant = await Restaurant.findById(booking.restaurant);
    restaurant.reviews.push({
      userId: req.user.id,
      rating,
      comment,
      photos: photos || []
    });

    // Update restaurant rating
    const totalRating = restaurant.reviews.reduce((sum, review) => sum + review.rating, 0);
    restaurant.rating = totalRating / restaurant.reviews.length;
    await restaurant.save();

    res.json({ message: 'Review added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding review', error });
  }
});

// Check availability
router.post('/check-availability', async (req, res) => {
  try {
    const { restaurantId, date, time, partySize } = req.body;
    
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant || !restaurant.acceptsReservations) {
      return res.status(400).json({ message: 'Restaurant does not accept reservations' });
    }

    // Check existing bookings for that time slot
    const requestedDate = new Date(date);
    const existingBookings = await Booking.find({
      restaurant: restaurantId,
      'bookingDetails.date': requestedDate,
      'bookingDetails.time': time,
      status: { $in: ['pending', 'confirmed'] }
    });

    // Simple availability check (can be enhanced with table management)
    const totalBooked = existingBookings.reduce((sum, booking) => sum + booking.bookingDetails.partySize, 0);
    const maxCapacity = restaurant.bookingSettings.maxPartySize * 10; // Assume 10 tables

    const isAvailable = (totalBooked + partySize) <= maxCapacity;

    res.json({ 
      available: isAvailable,
      message: isAvailable ? 'Time slot available' : 'Time slot fully booked'
    });
  } catch (error) {
    res.status(500).json({ message: 'Error checking availability', error });
  }
});

module.exports = router;
