const fetch = require('node-fetch');

async function testInterviewEndpoint() {
  try {
    console.log('Testing interview endpoint...');
    
    // Test if server is responding
    const response = await fetch('http://localhost:5001/ping');
    if (response.ok) {
      console.log('✅ Server is running');
    } else {
      console.log('❌ Server not responding');
      return;
    }
    
    // Test interview endpoint without auth (should fail with 401)
    console.log('\nTesting interview endpoint without auth...');
    const interviewResponse = await fetch('http://localhost:5001/api/interviews/start-ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ source: 'resume' })
    });
    
    console.log('Response status:', interviewResponse.status);
    const responseText = await interviewResponse.text();
    console.log('Response body:', responseText);
    
    if (interviewResponse.status === 401) {
      console.log('✅ Endpoint is working (correctly rejecting unauthorized requests)');
    } else {
      console.log('❌ Unexpected response');
    }
    
  } catch (error) {
    console.error('❌ Error testing endpoint:', error.message);
  }
}

testInterviewEndpoint();
