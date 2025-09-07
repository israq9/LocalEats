const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Challenge = require('../models/Challenge');
const User = require('../models/User');

const sampleChallenges = [
  {
    title: 'Cuisine Explorer',
    description: 'Try dishes from 5 different cuisines in one month',
    category: 'cuisine-explorer',
    challengeType: 'individual',
    difficulty: 'medium',
    requirements: [
      { type: 'try-cuisine', target: 'Italian', count: 1 },
      { type: 'try-cuisine', target: 'Asian', count: 1 },
      { type: 'try-cuisine', target: 'Mexican', count: 1 },
      { type: 'try-cuisine', target: 'Indian', count: 1 },
      { type: 'try-cuisine', target: 'Mediterranean', count: 1 }
    ],
    rewards: {
      points: 500,
      badge: 'Cuisine Explorer'
    },
    duration: {
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    },
    isActive: true,
    maxParticipants: 100,
    participants: [],
    leaderboard: []
  },
  {
    title: 'Local Food Hero',
    description: 'Discover and review 10 local restaurants in your area',
    category: 'local-discovery',
    challengeType: 'individual',
    difficulty: 'easy',
    requirements: [
      { type: 'visit-restaurant', target: 'local', count: 10 },
      { type: 'post-review', target: 'restaurant', count: 10 }
    ],
    rewards: {
      points: 300,
      badge: 'Local Food Hero'
    },
    duration: {
      startDate: new Date(),
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000) // 45 days
    },
    isActive: true,
    maxParticipants: 200,
    participants: [],
    leaderboard: []
  },
  {
    title: 'Healthy Eating Champion',
    description: 'Visit healthy restaurants and share your experience',
    category: 'healthy-eating',
    challengeType: 'individual',
    difficulty: 'hard',
    requirements: [
      { type: 'visit-restaurant', target: 'healthy', count: 21 }
    ],
    rewards: {
      points: 750,
      badge: 'Healthy Eating Champion'
    },
    duration: {
      startDate: new Date(),
      endDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000) // 25 days
    },
    isActive: true,
    maxParticipants: 50,
    participants: [],
    leaderboard: []
  },
  {
    title: 'Social Foodie',
    description: 'Dine with friends and share your experiences',
    category: 'social-dining',
    challengeType: 'individual',
    difficulty: 'easy',
    requirements: [
      { type: 'dine-with-buddy', target: 'friends', count: 5 },
      { type: 'share-recipe', target: 'social-media', count: 5 }
    ],
    rewards: {
      points: 400,
      badge: 'Social Foodie'
    },
    duration: {
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    },
    isActive: true,
    maxParticipants: 150,
    participants: [],
    leaderboard: []
  },
  {
    title: 'Review Master',
    description: 'Write detailed reviews for 15 different restaurants',
    category: 'review-master',
    challengeType: 'individual',
    difficulty: 'medium',
    requirements: [
      { type: 'post-review', target: 'detailed', count: 15 },
      { type: 'visit-restaurant', target: 'new', count: 10 }
    ],
    rewards: {
      points: 600,
      badge: 'Review Master'
    },
    duration: {
      startDate: new Date(),
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days
    },
    isActive: true,
    maxParticipants: 75,
    participants: [],
    leaderboard: []
  }
];

async function addSampleChallenges() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find an admin user to set as creator
    let adminUser = await User.findOne({ userType: 'admin' });
    if (!adminUser) {
      // Create a default admin user if none exists
      adminUser = new User({
        name: 'System Admin',
        email: 'admin@localeats.com',
        password: 'hashedpassword',
        userType: 'admin',
        isVerified: true
      });
      await adminUser.save();
      console.log('Created admin user');
    }

    // Add createdBy field to challenges
    const challengesWithCreator = sampleChallenges.map(challenge => ({
      ...challenge,
      createdBy: adminUser._id
    }));

    // Clear existing challenges (optional)
    // await Challenge.deleteMany({});
    // console.log('Cleared existing challenges');

    // Create challenges
    for (const challengeData of challengesWithCreator) {
      const existingChallenge = await Challenge.findOne({ title: challengeData.title });
      if (existingChallenge) {
        console.log(`Challenge "${challengeData.title}" already exists, skipping...`);
        continue;
      }

      const challenge = new Challenge(challengeData);
      await challenge.save();
      console.log(`Created challenge: ${challenge.title}`);
    }

    console.log('Sample challenges added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error adding sample challenges:', error);
    process.exit(1);
  }
}

addSampleChallenges();
