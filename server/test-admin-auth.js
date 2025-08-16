require('dotenv').config();
const axios = require('axios');

const SERVER_URL = 'http://localhost:3001';
const ADMIN_ENDPOINT = `${SERVER_URL}/api/daily-game/admin/generate-content`;

async function testAdminAuth() {
  console.log('🧪 Testing Admin Endpoint Authentication\n');

  // Test 1: No authentication header (should fail)
  console.log('Test 1: Request without admin key');
  try {
    const response = await axios.post(ADMIN_ENDPOINT);
    console.log('❌ FAILED: Request should have been rejected');
    console.log('Response:', response.data);
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.log('✅ PASSED: Request correctly rejected (401 Unauthorized)');
      console.log('Response:', error.response.data);
    } else {
      console.log('❌ UNEXPECTED ERROR:', error.message);
    }
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Test 2: Wrong authentication key (should fail)
  console.log('Test 2: Request with wrong admin key');
  try {
    const response = await axios.post(ADMIN_ENDPOINT, {}, {
      headers: {
        'X-Admin-Key': 'wrong-key-123'
      }
    });
    console.log('❌ FAILED: Request should have been rejected');
    console.log('Response:', response.data);
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.log('✅ PASSED: Request correctly rejected (401 Unauthorized)');
      console.log('Response:', error.response.data);
    } else {
      console.log('❌ UNEXPECTED ERROR:', error.message);
    }
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Test 3: Correct authentication key (should succeed)
  console.log('Test 3: Request with correct admin key');
  const adminKey = process.env.ADMIN_API_KEY;
  
  if (!adminKey) {
    console.log('❌ ADMIN_API_KEY not found in environment variables');
    console.log('Please make sure you have set ADMIN_API_KEY in your .env file');
    return;
  }

  try {
    const response = await axios.post(ADMIN_ENDPOINT, {}, {
      headers: {
        'X-Admin-Key': adminKey
      }
    });
    console.log('✅ PASSED: Request accepted with valid admin key');
    console.log('Response:', response.data);
  } catch (error) {
    if (error.response) {
      console.log('❌ FAILED: Request rejected despite valid key');
      console.log('Status:', error.response.status);
      console.log('Response:', error.response.data);
    } else {
      console.log('❌ NETWORK ERROR:', error.message);
    }
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Test 4: Rate limiting test
  console.log('Test 4: Rate limiting test (making multiple requests)');
  for (let i = 1; i <= 6; i++) {
    try {
      const response = await axios.post(ADMIN_ENDPOINT, {}, {
        headers: {
          'X-Admin-Key': adminKey
        }
      });
      console.log(`Request ${i}: ✅ Success`);
    } catch (error) {
      if (error.response && error.response.status === 429) {
        console.log(`Request ${i}: ✅ Rate limited (429) - Protection working!`);
        console.log('Response:', error.response.data);
        break;
      } else {
        console.log(`Request ${i}: ❌ Error:`, error.response?.data || error.message);
      }
    }
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

// Run the tests
testAdminAuth().catch(console.error);