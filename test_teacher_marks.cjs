const axios = require('axios');

const API_BASE_URL = (process.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/;+$/, '');
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || '';

async function testTeacher() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD environment variables before running.');
    process.exit(1);
  }
  try {
    const loginRes = await axios.post(`${API_BASE_URL}/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });
    const adminToken = loginRes.data.data.token;
    const schoolId = loginRes.data.data.schoolId;

    const teachersRes = await axios.get(`${API_BASE_URL}/admin/teachers?schoolId=${schoolId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('Teachers count:', teachersRes.data.data?.length ?? 0);

    const pubRes = await axios.put(`${API_BASE_URL}/admin/marks/publish`, {
      schoolId,
      className: '6-B',
      examName: 'First Term Examination'
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('Publish status:', pubRes.data?.success);
  } catch (err) {
    console.error('Error status:', err.response?.status);
    console.error('Error data:', err.response?.data || err.message);
  }
}

testTeacher();
