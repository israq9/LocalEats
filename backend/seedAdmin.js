// seedAdmin.js - Create default admin user
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const createDefaultAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ userType: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
      return;
    }

    // Create unique admin credentials
    const adminEmail = 'admin@le.com';
    const adminPassword = 'niloy'; // Admin password
    const adminName = 'System Administrator';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // Create admin user
    const adminUser = new User({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      userType: 'admin',
      requestedRole: 'admin',
      roleApproved: true,
      roleApprovedBy: null, // Self-created admin
      roleApprovedAt: new Date(),
      bio: 'System Administrator for LocalEats platform',
      verified: true,
      isActive: true,
      accountStatus: 'active'
    });

    await adminUser.save();

    console.log('✅ Default admin user created successfully!');
    console.log('📧 Email:', adminEmail);
    console.log('🔑 Password:', adminPassword);
    console.log('🆔 User ID:', adminUser._id);
    console.log('⚠️  Please change the password after first login!');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the script
createDefaultAdmin();
