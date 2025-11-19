require('dotenv').config();
const { chatCompletion } = require('../services/openai');

(async () => {
  try {
    console.log('🧪 Testing OpenAI Integration...\n');
    
    const res = await chatCompletion([
      { role: 'system', content: 'You are concise.' },
      { role: 'user', content: 'Say hello in one sentence.' }
    ], { max_tokens: 40 });
    
    console.log('✅ OpenAI test successful!');
    console.log('Response:', res);
  } catch (err) {
    console.error('❌ OpenAI test failed:', err.message);
    console.log('\n💡 Troubleshooting tips:');
    console.log('   - Check OPENAI_API_KEY in .env file');
    console.log('   - Ensure the key is valid and not expired');
    console.log('   - Restart the server after updating .env');
  }
})();
