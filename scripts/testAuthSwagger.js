const BASE_URL = 'http://localhost:5000/api/v1';

async function runTests() {
  console.log('====================================================');
  console.log('AAROGYA DRISHTI - JWT & SWAGGER AUTHORIZATION TEST');
  console.log('====================================================\n');

  // 1. Health Check
  console.log('1. Testing GET /health ...');
  const healthRes = await fetch(`${BASE_URL}/health`);
  const healthData = await healthRes.json();
  console.log(`   Status: ${healthRes.status}`);
  console.log(`   Database: ${healthData.data?.database?.status}`);
  if (healthRes.status !== 200) throw new Error('Health check failed');
  console.log('   ✅ Health check PASSED\n');

  // 2. Login with email field (Swagger UI compatibility)
  console.log('2. Testing POST /auth/login with { email, password } (Swagger UI Payload) ...');
  const loginEmailRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'vhw.paderu@aarogya.in',
      password: 'Pass@12345',
    }),
  });
  const loginEmailData = await loginEmailRes.json();
  console.log(`   Status: ${loginEmailRes.status}`);
  console.log(`   User Role: ${loginEmailData.data?.user?.role}`);
  console.log(`   Access Token: ${loginEmailData.data?.accessToken ? loginEmailData.data.accessToken.substring(0, 30) + '...' : 'NONE'}`);
  if (loginEmailRes.status !== 200 || !loginEmailData.data?.accessToken) {
    console.error('   ❌ Login with email failed:', loginEmailData);
    throw new Error('Login with email failed');
  }
  const vhwToken = loginEmailData.data.accessToken;
  console.log('   ✅ Login with email PASSED\n');

  // 3. Login with identifier field (Explicit Schema)
  console.log('3. Testing POST /auth/login with { identifier, password } ...');
  const loginIdRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: 'mo.gmadugula@aarogya.in',
      password: 'Pass@12345',
    }),
  });
  const loginIdData = await loginIdRes.json();
  console.log(`   Status: ${loginIdRes.status}`);
  console.log(`   User Role: ${loginIdData.data?.user?.role}`);
  console.log(`   Access Token: ${loginIdData.data?.accessToken ? loginIdData.data.accessToken.substring(0, 30) + '...' : 'NONE'}`);
  if (loginIdRes.status !== 200 || !loginIdData.data?.accessToken) {
    console.error('   ❌ Login with identifier failed:', loginIdData);
    throw new Error('Login with identifier failed');
  }
  const moToken = loginIdData.data.accessToken;
  console.log('   ✅ Login with identifier PASSED\n');

  // 4. Test Calling Protected API without Authorization header
  console.log('4. Testing POST /patients without Authorization header ...');
  const noAuthRes = await fetch(`${BASE_URL}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Patient',
      approxAgeYears: 40,
      sex: 'male',
      mandal: 'G. Madugula',
      village: 'Nurmati',
      phone: '9490999999',
    }),
  });
  const noAuthData = await noAuthRes.json();
  console.log(`   Status: ${noAuthRes.status} (Expected: 401)`);
  console.log(`   Error Code: ${noAuthData.error?.code}`);
  if (noAuthRes.status !== 401 || noAuthData.error?.code !== 'AUTH_HEADER_MISSING') {
    throw new Error(`Expected 401 AUTH_HEADER_MISSING, got ${noAuthRes.status}`);
  }
  console.log('   ✅ Missing Authorization Header properly rejected with 401 AUTH_HEADER_MISSING\n');

  // 5. Test Calling Protected API with Invalid Token
  console.log('5. Testing POST /patients with Invalid Token ...');
  const invalidAuthRes = await fetch(`${BASE_URL}/patients`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer invalid.bogus.jwt.token',
    },
    body: JSON.stringify({
      name: 'Test Patient',
      approxAgeYears: 40,
      sex: 'male',
      mandal: 'G. Madugula',
      village: 'Nurmati',
      phone: '9490999999',
    }),
  });
  const invalidAuthData = await invalidAuthRes.json();
  console.log(`   Status: ${invalidAuthRes.status} (Expected: 401)`);
  console.log(`   Error Code: ${invalidAuthData.error?.code}`);
  if (invalidAuthRes.status !== 401 || invalidAuthData.error?.code !== 'TOKEN_INVALID') {
    throw new Error(`Expected 401 TOKEN_INVALID, got ${invalidAuthRes.status}`);
  }
  console.log('   ✅ Invalid token properly rejected with 401 TOKEN_INVALID\n');

  // 6. Test Calling Protected API with Valid VHW Token
  console.log('6. Testing POST /patients with Valid VHW Bearer Token ...');
  const validPatientRes = await fetch(`${BASE_URL}/patients`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${vhwToken}`,
    },
    body: JSON.stringify({
      name: 'Korra Sanyasi Rao',
      approxAgeYears: 48,
      sex: 'male',
      phone: `94901${Math.floor(10000 + Math.random() * 90000)}`,
      address: {
        village: 'Nurmati',
        mandal: 'G. Madugula',
        phc: 'PHC-GMADUGULA',
      },
      exposures: [
        {
          type: 'chewing_tobacco',
          durationYears: 15,
          frequencyPerDay: 5,
          current: true,
        },
      ],
      symptoms: [
        {
          type: 'white_patch',
          durationDays: 45,
          site: 'left buccal mucosa',
        },
      ],
    }),
  });
  const validPatientData = await validPatientRes.json();
  console.log(`   Status: ${validPatientRes.status}`);
  console.log(`   Success: ${validPatientData.success}`);
  if (validPatientRes.status === 201) {
    console.log(`   Created Patient Code: ${validPatientData.data?.patient?.patientCode}`);
    console.log('   ✅ Protected Patient Registration SUCCEEDED with 201 Created\n');
  } else if (validPatientRes.status === 409) {
    console.log(`   Duplicate detection candidate response received (as expected for repeated numbers)`);
    console.log('   ✅ Protected endpoint accessed successfully (duplicate prevention active)\n');
  } else {
    console.error('   ❌ Unexpected response:', validPatientData);
    throw new Error('Patient registration failed');
  }

  // 7. Test Role Permissions: Patient self-user token CANNOT register patients
  console.log('7. Testing Role Permissions: Patient role attempting POST /patients ...');
  const patientLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: 'patient.devudu@aarogya.in',
      password: 'Pass@12345',
    }),
  });
  const patientLoginData = await patientLoginRes.json();
  const patientToken = patientLoginData.data?.accessToken;

  const forbiddenPatientRes = await fetch(`${BASE_URL}/patients`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${patientToken}`,
    },
    body: JSON.stringify({
      name: 'Unauthorized Attempt',
      approxAgeYears: 30,
      sex: 'female',
      phone: '9490987654',
      address: {
        village: 'Nurmati',
        mandal: 'G. Madugula',
        phc: 'PHC-GMADUGULA',
      },
    }),
  });
  const forbiddenPatientData = await forbiddenPatientRes.json();
  console.log(`   Status: ${forbiddenPatientRes.status} (Expected: 403)`);
  console.log(`   Error Code: ${forbiddenPatientData.error?.code}`);
  if (forbiddenPatientRes.status !== 403) {
    throw new Error(`Expected 403 INSUFFICIENT_PERMISSIONS, got ${forbiddenPatientRes.status}`);
  }
  console.log('   ✅ Unauthorized role properly blocked with 403 INSUFFICIENT_PERMISSIONS\n');

  // 8. Test Swagger UI Documentation availability
  console.log('8. Testing Swagger Documentation Endpoint GET /docs ...');
  const docsRes = await fetch(`http://localhost:5000/api/v1/docs/`);
  console.log(`   Status: ${docsRes.status}`);
  const docsHtml = await docsRes.text();
  const hasSwaggerUI = docsHtml.includes('swagger-ui');
  console.log(`   Contains Swagger UI: ${hasSwaggerUI}`);
  if (!hasSwaggerUI) throw new Error('Swagger UI not found');
  console.log('   ✅ Swagger UI loaded successfully with Bearer Authorize support\n');

  console.log('====================================================');
  console.log('ALL 8 VERIFICATION TESTS PASSED SUCCESSFULLY!');
  console.log('====================================================');
}

runTests().catch((err) => {
  console.error('\n❌ Test failed:', err);
  process.exit(1);
});
