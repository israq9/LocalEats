// testAdmin.js - Test admin endpoints
const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const testAdminEndpoints = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin user exists
    const adminUser = await User.findOne({ userType: 'admin' });
    if (adminUser) {
      console.log('✅ Admin user found:');
      console.log('   Email:', adminUser.email);
      console.log('   User Type:', adminUser.userType);
      console.log('   Role Approved:', adminUser.roleApproved);
      console.log('   Account Status:', adminUser.accountStatus);
    } else {
      console.log('❌ No admin user found');
    }

    // Check total users
    const totalUsers = await User.countDocuments();
    console.log('📊 Total users in database:', totalUsers);

    // Check users by type
    const foodies = await User.countDocuments({ userType: 'foodie' });
    const restaurants = await User.countDocuments({ userType: 'restaurant' });
    const admins = await User.countDocuments({ userType: 'admin' });
    
    console.log('📊 Users by type:');
    console.log('   Foodies:', foodies);
    console.log('   Restaurants:', restaurants);
    console.log('   Admins:', admins);

    // Check pending approvals
    const pendingApprovals = await User.countDocuments({ 
      roleApproved: false,
      requestedRole: { $ne: 'foodie' }
    });
    console.log('⏳ Pending role approvals:', pendingApprovals);

    // Test user query (similar to admin endpoint)
    const users = await User.find({})
      .select('-password')
      .limit(5)
      .sort({ createdAt: -1 });
    
    console.log('👥 Sample users:');
    users.forEach(user => {
      console.log(`   - ${user.name} (${user.email}) - ${user.userType} - Approved: ${user.roleApproved}`);
    });

  } catch (error) {
    console.error('❌ Error testing admin endpoints:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
};

// Run the test
testAdminEndpoints();
