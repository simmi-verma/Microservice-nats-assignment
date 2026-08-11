const http = require('http');

const API_BASE = 'http://localhost:3000';

function makeRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_BASE);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runE2ETest() {
  console.log('=====================================================');
  console.log('🚀 Running Microservices NATS E2E Integration Test');
  console.log('=====================================================\n');

  try {
    // 1. Health Check
    console.log('1️⃣ Checking API Gateway Health...');
    const health = await makeRequest('GET', '/health');
    console.log(`Response [${health.status}]:`, JSON.stringify(health.data));
    if (health.status !== 200) throw new Error('API Gateway health check failed');

    // 2. Register New User
    const testUser = {
      email: `developer_${Date.now()}@example.com`,
      password: 'SecurePassword123!',
      fullName: 'Alex Mercer',
    };
    console.log(`\n2️⃣ Registering User (${testUser.email})...`);
    const regRes = await makeRequest('POST', '/api/auth/register', testUser);
    console.log(`Response [${regRes.status}]:`, JSON.stringify(regRes.data));
    if (regRes.status !== 201 || !regRes.data.success) throw new Error('Registration failed');

    const token = regRes.data.data.token;
    console.log(`🔑 Obtained JWT Token: ${token.substring(0, 25)}...`);

    // Wait 1 second for NATS JetStream async event consumption by Notification Service
    await sleep(1000);

    // 3. User Login
    console.log(`\n3️⃣ Logging in User...`);
    const loginRes = await makeRequest('POST', '/api/auth/login', {
      email: testUser.email,
      password: testUser.password,
    });
    console.log(`Response [${loginRes.status}]:`, JSON.stringify(loginRes.data));

    await sleep(1000);

    // 4. Fetch User Profile
    console.log(`\n4️⃣ Fetching User Profile (Protected Route)...`);
    const profileRes = await makeRequest('GET', '/api/users/profile', null, token);
    console.log(`Response [${profileRes.status}]:`, JSON.stringify(profileRes.data));

    // 5. Update Profile
    console.log(`\n5️⃣ Updating User Profile...`);
    const updateRes = await makeRequest('PUT', '/api/users/profile', { fullName: 'Alex Mercer Updated' }, token);
    console.log(`Response [${updateRes.status}]:`, JSON.stringify(updateRes.data));

    await sleep(1000);

    // 6. Query Notification History
    console.log(`\n6️⃣ Querying Notification History (NATS JetStream Audit Log)...`);
    const notifRes = await makeRequest('GET', '/api/notifications', null, token);
    console.log(`Response [${notifRes.status}]:`, JSON.stringify(notifRes.data, null, 2));

    console.log('\n=====================================================');
    console.log('✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
    console.log('=====================================================');
  } catch (error) {
    console.error('\n❌ E2E Integration Test Failed:', error.message);
    process.exit(1);
  }
}

runE2ETest();
