const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const Restaurant = require('../models/Restaurant');

const sampleRestaurants = [
  {
    email: 'contact@bellavista.com',
    password: 'password123',
    name: 'Bella Vista Italian',
    description: 'Authentic Italian cuisine with a modern twist',
    cuisine: ['Italian', 'Mediterranean'],
    address: {
      street: '123 Main Street',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      coordinates: { lat: 40.7128, lng: -74.0060 }
    },
    contact: {
      phone: '+1-555-0101',
      email: 'reservations@bellavista.com',
      website: 'https://bellavista.com'
    },
    priceRange: '$$$',
    rating: 4.5,
    capacity: 80,
    amenities: ['WiFi', 'Parking', 'Outdoor Seating', 'Bar'],
    acceptsReservations: true,
    isVerified: true,
    accountStatus: 'active',
    isActive: true,
    openHours: {
      monday: { open: '11:00', close: '22:00' },
      tuesday: { open: '11:00', close: '22:00' },
      wednesday: { open: '11:00', close: '22:00' },
      thursday: { open: '11:00', close: '22:00' },
      friday: { open: '11:00', close: '23:00' },
      saturday: { open: '11:00', close: '23:00' },
      sunday: { open: '12:00', close: '21:00' }
    }
  },
  {
    email: 'info@spicegarden.com',
    password: 'password123',
    name: 'Spice Garden',
    description: 'Traditional Indian and Thai flavors',
    cuisine: ['Indian', 'Thai', 'Asian'],
    address: {
      street: '456 Oak Avenue',
      city: 'New York',
      state: 'NY',
      zipCode: '10002',
      coordinates: { lat: 40.7200, lng: -74.0100 }
    },
    contact: {
      phone: '+1-555-0102',
      email: 'bookings@spicegarden.com',
      website: 'https://spicegarden.com'
    },
    priceRange: '$$',
    rating: 4.3,
    capacity: 60,
    amenities: ['WiFi', 'Takeout', 'Delivery', 'Vegetarian Options'],
    acceptsReservations: true,
    isVerified: true,
    accountStatus: 'active',
    isActive: true,
    openHours: {
      monday: { open: '17:00', close: '22:00' },
      tuesday: { open: '17:00', close: '22:00' },
      wednesday: { open: '17:00', close: '22:00' },
      thursday: { open: '17:00', close: '22:00' },
      friday: { open: '17:00', close: '23:00' },
      saturday: { open: '12:00', close: '23:00' },
      sunday: { open: '12:00', close: '21:00' }
    }
  },
  {
    email: 'hello@oceanbreeze.com',
    password: 'password123',
    name: 'Ocean Breeze Seafood',
    description: 'Fresh seafood with ocean views',
    cuisine: ['Seafood', 'American', 'Contemporary'],
    address: {
      street: '789 Harbor Drive',
      city: 'New York',
      state: 'NY',
      zipCode: '10003',
      coordinates: { lat: 40.7300, lng: -74.0200 }
    },
    contact: {
      phone: '+1-555-0103',
      email: 'reserve@oceanbreeze.com',
      website: 'https://oceanbreeze.com'
    },
    priceRange: '$$$$',
    rating: 4.7,
    capacity: 120,
    amenities: ['WiFi', 'Parking', 'Ocean View', 'Bar', 'Private Dining'],
    acceptsReservations: true,
    isVerified: true,
    accountStatus: 'active',
    isActive: true,
    openHours: {
      monday: { closed: true },
      tuesday: { open: '17:00', close: '22:00' },
      wednesday: { open: '17:00', close: '22:00' },
      thursday: { open: '17:00', close: '22:00' },
      friday: { open: '17:00', close: '23:00' },
      saturday: { open: '16:00', close: '23:00' },
      sunday: { open: '16:00', close: '21:00' }
    }
  }
];

async function addSampleRestaurants() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing restaurants (optional - remove this line if you want to keep existing data)
    // await Restaurant.deleteMany({});
    // console.log('Cleared existing restaurants');

    // Hash passwords and create restaurants
    for (const restaurantData of sampleRestaurants) {
      // Check if restaurant already exists
      const existingRestaurant = await Restaurant.findOne({ email: restaurantData.email });
      if (existingRestaurant) {
        console.log(`Restaurant ${restaurantData.name} already exists, skipping...`);
        continue;
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      restaurantData.password = await bcrypt.hash(restaurantData.password, salt);

      // Create restaurant
      const restaurant = new Restaurant(restaurantData);
      await restaurant.save();
      console.log(`Created restaurant: ${restaurant.name}`);
    }

    console.log('Sample restaurants added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error adding sample restaurants:', error);
    process.exit(1);
  }
}

addSampleRestaurants();
