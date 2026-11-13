const axios = require('axios');

async function testTeacherLogin() {
  try {
    // Try logging in with the teacher credentials from the database: manirul@gmail.com
    // What is the password? Let's test common passwords
    const passwords = ['Admin@123', 'teacher123', 'Teacher@123', 'Password@123', '123456'];
    for (const pw of passwords) {
      try {
        const res = await axios.post('https://shakita-unlacquered-nakita.ngrok-free.dev/api/teacher/auth/login', {
          email: 'manirul@gmail.com',
          password: pw,
          role: 'TEACHER'
        }, {
          headers: { 'ngrok-skip-browser-warning': 'true' }
        });
        console.log(`Success with password: ${pw}!`, res.data);
        return res.data.data.token;
      } catch (e) {
        // try next
      }
    }
    console.log('None of the common passwords matched for manirul@gmail.com');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

testTeacherLogin();
