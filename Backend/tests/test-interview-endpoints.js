// Test script for interview endpoints
const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5001/api';
let authToken = null;
let interviewId = null;

async function testInterviewEndpoints() {
    console.log('🧪 Testing Interview Endpoints...\n');
    
    try {
        // Step 1: Login to get token
        console.log('1. Testing login...');
        const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'test@example.com',
                password: 'password123'
            })
        });
        
        if (!loginResponse.ok) {
            console.log('⚠️  Login failed, you may need to create a test user first');
            console.log('   You can skip this test and test manually through the frontend');
            return;
        }
        
        const loginData = await loginResponse.json();
        authToken = loginData.token;
        console.log('✅ Login successful\n');
        
        // Step 2: Test starting an interview
        console.log('2. Testing interview start...');
        const startResponse = await fetch(`${BASE_URL}/interviews/start-ai`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                source: 'topic',
                topic: 'Data Structures & Algorithms',
                difficulty: 'medium'
            })
        });
        
        if (!startResponse.ok) {
            const errorData = await startResponse.json();
            console.log(`❌ Failed to start interview: ${errorData.error}`);
            return;
        }
        
        const startData = await startResponse.json();
        interviewId = startData.interview._id;
        console.log(`✅ Interview started successfully with ID: ${interviewId}`);
        console.log(`   Questions generated: ${startData.interview.questions.length}`);
        console.log(`   Status: ${startData.interview.status}\n`);
        
        // Step 3: Test getting interview
        console.log('3. Testing get interview...');
        const getResponse = await fetch(`${BASE_URL}/interviews/${interviewId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (!getResponse.ok) {
            console.log('❌ Failed to get interview');
            return;
        }
        
        const getData = await getResponse.json();
        console.log(`✅ Interview retrieved successfully`);
        console.log(`   Questions: ${getData.interview.questions.length}`);
        console.log(`   Topic: ${getData.interview.topic}\n`);
        
        // Step 4: Test saving an answer
        console.log('4. Testing save answer...');
        const firstQuestion = getData.interview.questions[0];
        const saveResponse = await fetch(`${BASE_URL}/interviews/${interviewId}/save-answer`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                qid: firstQuestion.qid,
                userApproach: 'I will use a hash map to solve this problem efficiently.',
                userCode: 'function solve(nums) { return nums.reduce((acc, num) => acc + num, 0); }',
                codeLanguage: 'JavaScript',
                action: 'save'
            })
        });
        
        if (!saveResponse.ok) {
            console.log('❌ Failed to save answer');
            return;
        }
        
        const saveData = await saveResponse.json();
        console.log(`✅ Answer saved successfully`);
        console.log(`   Approach: ${saveData.question.userApproach ? 'Saved' : 'Not saved'}`);
        console.log(`   Code: ${saveData.question.userCode ? 'Saved' : 'Not saved'}\n`);
        
        // Step 5: Test submitting a question
        console.log('5. Testing question submission...');
        const submitQResponse = await fetch(`${BASE_URL}/interviews/${interviewId}/save-answer`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                qid: firstQuestion.qid,
                action: 'submit_question'
            })
        });
        
        if (!submitQResponse.ok) {
            console.log('❌ Failed to submit question');
            return;
        }
        
        const submitQData = await submitQResponse.json();
        console.log(`✅ Question submitted successfully`);
        console.log(`   Answered at: ${submitQData.question.answeredAt ? 'Set' : 'Not set'}`);
        console.log(`   Time taken: ${submitQData.question.timeTakenSec || 'Not set'}\n`);
        
        // Step 6: Test getting a hint
        console.log('6. Testing hint generation...');
        const hintResponse = await fetch(`${BASE_URL}/interviews/${interviewId}/hint`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                qid: firstQuestion.qid
            })
        });
        
        if (!hintResponse.ok) {
            console.log('❌ Failed to get hint');
            return;
        }
        
        const hintData = await hintResponse.json();
        console.log(`✅ Hint generated successfully`);
        console.log(`   Hint: ${hintData.hint.substring(0, 100)}...\n`);
        
        // Step 7: Test submitting the entire interview
        console.log('7. Testing interview submission...');
        const submitResponse = await fetch(`${BASE_URL}/interviews/${interviewId}/submit`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                finishNote: 'Test interview completed'
            })
        });
        
        if (!submitResponse.ok) {
            console.log('❌ Failed to submit interview');
            return;
        }
        
        const submitData = await submitResponse.json();
        console.log(`✅ Interview submitted successfully`);
        console.log(`   Status: ${submitData.interview.status}`);
        console.log(`   Total Score: ${submitData.interview.totalScore ? Math.round(submitData.interview.totalScore * 100) + '%' : 'Not set'}`);
        console.log(`   Questions graded: ${submitData.interview.questions.filter(q => q.score !== undefined).length}/${submitData.interview.questions.length}\n`);
        
        console.log('🎉 All tests passed successfully!');
        
    } catch (error) {
        console.error('❌ Test failed with error:', error.message);
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    testInterviewEndpoints();
}

module.exports = { testInterviewEndpoints };
