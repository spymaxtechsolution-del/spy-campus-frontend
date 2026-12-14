const axios = require('axios');

const API_BASE_URL = (process.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/;+$/, '');
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || '';

async function test() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD environment variables before running.');
    process.exit(1);
  }
  try {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });
    const token = res.data.data.token;
    const schoolId = res.data.data.schoolId;

    const classResultsRes = await axios.get(`${API_BASE_URL}/admin/marks/class-results`, {
      params: { schoolId, className: '6-B', examName: 'First Term Examination' },
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Class results count:', classResultsRes.data.data?.length ?? 0);

    const studentMarksRes = await axios.get(`${API_BASE_URL}/admin/marks/student/STU000004`, {
      params: { schoolId },
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Student marks fetched:', Boolean(studentMarksRes.data.success));

    const marksheetRes = await axios.get(`${API_BASE_URL}/admin/marks/student/STU000004/marksheet`, {
      params: { schoolId },
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Marksheet fetched:', Boolean(marksheetRes.data.success));
  } catch (err) {
    console.error('Error status:', err.response?.status);
    console.error('Error data:', err.response?.data || err.message);
  }
}

test();
