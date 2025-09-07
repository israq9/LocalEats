const axios = require('axios');

async function testRestaurantAPI() {
  try {
    console.log('Testing restaurant API...');
    const response = await axios.get('http://localhost:5001/api/restaurants');
    console.log('Status:', response.status);
    console.log('Data:', JSON.stringify(response.data, null, 2));
    console.log('Number of restaurants:', response.data.length);
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testRestaurantAPI();
