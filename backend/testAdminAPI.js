// testAdminAPI.js - Test admin API endpoints
const http = require('http');

const BASE_URL = 'http://localhost:5001/api';

const makeRequest = (method, path, data = null, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5001,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

const testAdminAPI = async () => {
  try {
    console.log('🧪 Testing Admin API Endpoints...\n');

    // Step 1: Login as admin
    console.log('1️⃣ Logging in as admin...');
    const loginResponse = await makeRequest('POST', '/auth/login', {
      email: 'admin@le.com',
      password: 'niloy'
    });

    if (loginResponse.status !== 200) {
      throw new Error(`Login failed: ${loginResponse.data.message || 'Unknown error'}`);
    }

    const token = loginResponse.data.token;
    console.log('✅ Login successful');
    console.log('   Token received:', token ? 'Yes' : 'No');

    // Step 2: Test dashboard endpoint
    console.log('\n2️⃣ Testing dashboard endpoint...');
    const dashboardResponse = await makeRequest('GET', '/admin/dashboard', null, token);
    
    if (dashboardResponse.status !== 200) {
      throw new Error(`Dashboard failed: ${dashboardResponse.data.message || 'Unknown error'}`);
    }

    console.log('✅ Dashboard data:');
    console.log('   Total Users:', dashboardResponse.data.stats.totalUsers);
    console.log('   Foodies:', dashboardResponse.data.stats.totalFoodies);
    console.log('   Restaurants:', dashboardResponse.data.stats.totalRestaurants);
    console.log('   Admins:', dashboardResponse.data.stats.totalAdmins);
    console.log('   Pending Approvals:', dashboardResponse.data.stats.pendingRoleApprovals);

    // Step 3: Test users endpoint
    console.log('\n3️⃣ Testing users endpoint...');
    const usersResponse = await makeRequest('GET', '/admin/users', null, token);
    
    if (usersResponse.status !== 200) {
      throw new Error(`Users endpoint failed: ${usersResponse.data.message || 'Unknown error'}`);
    }

    console.log('✅ Users data:');
    console.log('   Total Users:', usersResponse.data.total);
    console.log('   Current Page:', usersResponse.data.currentPage);
    console.log('   Total Pages:', usersResponse.data.totalPages);
    console.log('   Users in this page:', usersResponse.data.users.length);

    // Step 4: Show sample users
    console.log('\n4️⃣ Sample users:');
    usersResponse.data.users.slice(0, 3).forEach(user => {
      console.log(`   - ${user.name} (${user.email})`);
      console.log(`     Type: ${user.userType}, Approved: ${user.roleApproved}`);
    });

    // Step 5: Test pending approvals filter
    console.log('\n5️⃣ Testing pending approvals filter...');
    const pendingResponse = await makeRequest('GET', '/admin/users?pendingApproval=true', null, token);
    
    if (pendingResponse.status !== 200) {
      throw new Error(`Pending approvals failed: ${pendingResponse.data.message || 'Unknown error'}`);
    }

    console.log('✅ Pending approvals:', pendingResponse.data.total);

    console.log('\n🎉 All admin API tests passed!');

  } catch (error) {
    console.error('❌ Error testing admin API:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the server is running:');
      console.log('   npm run dev');
    }
  }
};

// Run the test
testAdminAPI();
