const axios = require('axios');

const API_BASE_URL = (process.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/;+$/, '');
const TEACHER_EMAIL = process.env.TEST_TEACHER_EMAIL || '';
const TEACHER_PASSWORD = process.env.TEST_TEACHER_PASSWORD || '';

async function testTeacherLogin() {
  if (!TEACHER_EMAIL || !TEACHER_PASSWORD) {
    console.error('Set TEST_TEACHER_EMAIL and TEST_TEACHER_PASSWORD environment variables before running.');
    process.exit(1);
  }
  try {
    const res = await axios.post(`${API_BASE_URL}/teacher/auth/login`, {
      email: TEACHER_EMAIL,
      password: TEACHER_PASSWORD,
      role: 'TEACHER'
    });
    console.log('Teacher login status:', res.data?.success);
    return res.data?.data?.token;
  } catch (err) {
    console.error('Error:', err.response?.data?.message || err.message);
  }
}

testTeacherLogin();
