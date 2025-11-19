require('dotenv').config();
const { 
  chatCompletion, 
  generateResumeQuestions, 
  extractSkillsFromResume, 
  generateInterviewFeedback 
} = require('../services/openai');

(async () => {
  console.log('🧪 Testing Enhanced OpenAI Integration...\n');
  
  try {
    // Test 1: Basic chat completion
    console.log('1. Testing basic chat completion...');
    const basicRes = await chatCompletion([
      { role: 'system', content: 'You are concise.' },
      { role: 'user', content: 'Say hello in one sentence.' }
    ], { max_tokens: 40 });
    console.log('✅ Basic chat:', basicRes);
    
    // Test 2: Resume-based questions
    console.log('\n2. Testing resume-based questions...');
    const sampleResume = `John Doe
Software Engineer

SKILLS:
- React.js, Node.js, MongoDB, AWS
- JavaScript, TypeScript, Python
- RESTful APIs, GraphQL
- Docker, Kubernetes

EXPERIENCE:
- Built e-commerce platform using MERN stack
- Implemented microservices architecture
- Deployed applications to AWS cloud`;

    const questions = await generateResumeQuestions(sampleResume, 'Software Engineer');
    console.log('✅ Resume questions generated:');
    console.log(questions);
    
    // Test 3: Skill extraction
    console.log('\n3. Testing skill extraction...');
    const skills = await extractSkillsFromResume(sampleResume);
    console.log('✅ Skills extracted:', JSON.stringify(skills, null, 2));
    
    // Test 4: Interview feedback
    console.log('\n4. Testing interview feedback...');
    const feedback = await generateInterviewFeedback(
      'Tell me about a challenging project you worked on.',
      'I built an e-commerce platform using React and Node.js. The main challenge was handling high traffic during peak hours.',
      sampleResume
    );
    console.log('✅ Interview feedback:', feedback);
    
    console.log('\n🎉 All OpenAI tests completed successfully!');
    
  } catch (err) {
    console.error('❌ OpenAI test failed:', err.message);
    console.log('\n💡 Troubleshooting tips:');
    console.log('   - Check OPENAI_API_KEY in .env file');
    console.log('   - Ensure the key is valid and not expired');
    console.log('   - Restart the server after updating .env');
    console.log('   - Check network connectivity');
  }
})();
