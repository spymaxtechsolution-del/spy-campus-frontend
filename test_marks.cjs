const axios = require('axios');

async function test() {
  try {
    const res = await axios.post('https://shakita-unlacquered-nakita.ngrok-free.dev/api/auth/login', {
      email: 'admin@abcschool.com',
      password: 'Admin@123'
    }, {
      headers: { 'ngrok-skip-browser-warning': 'true' }
    });
    console.log('Login success:', JSON.stringify(res.data, null, 2));
    const token = res.data.data.token;
    const schoolId = res.data.data.schoolId;

    // Now test class results
    const classResultsRes = await axios.get(`https://shakita-unlacquered-nakita.ngrok-free.dev/api/admin/marks/class-results`, {
      params: { schoolId, className: '6-B', examName: 'First Term Examination' },
      headers: {
        'Authorization': `Bearer ${token}`,
        'ngrok-skip-browser-warning': 'true'
      }
    });
    console.log('Class results success:', JSON.stringify(classResultsRes.data, null, 2));

    // Test student marks
    const studentMarksRes = await axios.get(`https://shakita-unlacquered-nakita.ngrok-free.dev/api/admin/marks/student/STU000004`, {
      params: { schoolId },
      headers: {
        'Authorization': `Bearer ${token}`,
        'ngrok-skip-browser-warning': 'true'
      }
    });
    console.log('Student marks success:', JSON.stringify(studentMarksRes.data, null, 2));

    // Test marksheet
    const marksheetRes = await axios.get(`https://shakita-unlacquered-nakita.ngrok-free.dev/api/admin/marks/student/STU000004/marksheet`, {
      params: { schoolId },
      headers: {
        'Authorization': `Bearer ${token}`,
        'ngrok-skip-browser-warning': 'true'
      }
    });
    console.log('Marksheet success:', JSON.stringify(marksheetRes.data, null, 2));

  } catch (err) {
    console.error('Error status:', err.response?.status);
    console.error('Error data:', err.response?.data || err.message);
  }
}

test();
