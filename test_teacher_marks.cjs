const axios = require('axios');

async function testTeacher() {
  try {
    // Get teachers list using admin token to see teacher email
    const loginRes = await axios.post('https://shakita-unlacquered-nakita.ngrok-free.dev/api/auth/login', {
      email: 'admin@abcschool.com',
      password: 'Admin@123'
    }, {
      headers: { 'ngrok-skip-browser-warning': 'true' }
    });
    const adminToken = loginRes.data.data.token;
    const schoolId = loginRes.data.data.schoolId;

    const teachersRes = await axios.get(`https://shakita-unlacquered-nakita.ngrok-free.dev/api/admin/teachers?schoolId=${schoolId}`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'ngrok-skip-browser-warning': 'true'
      }
    });
    console.log('Teachers count:', teachersRes.data.data?.length);
    if (teachersRes.data.data?.length > 0) {
      console.log('First teacher:', JSON.stringify(teachersRes.data.data[0], null, 2));
    }

    // Also test publish / unpublish
    const pubRes = await axios.put('https://shakita-unlacquered-nakita.ngrok-free.dev/api/admin/marks/publish', {
      schoolId,
      className: '6-B',
      examName: 'First Term Examination'
    }, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'ngrok-skip-browser-warning': 'true'
      }
    });
    console.log('Publish result:', JSON.stringify(pubRes.data, null, 2));

  } catch (err) {
    console.error('Error status:', err.response?.status);
    console.error('Error data:', err.response?.data || err.message);
  }
}

testTeacher();
