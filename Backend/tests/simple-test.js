// Simple test for resume upload
const fs = require('fs');
const FormData = require('form-data');

async function simpleTest() {
  console.log("🧪 Simple Resume Upload Test...\n");

  try {
    // Create a test file
    const testContent = "John Doe\nSoftware Engineer\nSkills: React, Node.js, MongoDB";
    fs.writeFileSync('test-resume.txt', testContent);
    
    // Register user
    const registerRes = await fetch('http://localhost:5001/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: `test${Date.now()}@example.com`,
        password: 'testpass123'
      })
    });

    const { token } = await registerRes.json();
    console.log("✅ User registered, token received");

    // Upload file
    const formData = new FormData();
    formData.append('resume', fs.createReadStream('test-resume.txt'));

    const uploadRes = await fetch('http://localhost:5001/api/user/resume/file', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        ...formData.getHeaders()
      },
      body: formData
    });

    const result = await uploadRes.json();
    console.log("Upload result:", result);

    // Clean up
    fs.unlinkSync('test-resume.txt');
    
  } catch (error) {
    console.error("Error:", error.message);
  }
}

simpleTest();
