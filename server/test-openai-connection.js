require('dotenv').config();
const OpenAI = require('openai');

async function testOpenAIConnection() {
  console.log('🔍 Testing OpenAI API Connection...\n');
  
  // Check if API key is loaded
  const apiKey = process.env.OPENAI_API_KEY;
  console.log('🔑 API Key Status:');
  console.log(`   Loaded: ${apiKey ? 'YES' : 'NO'}`);
  console.log(`   Length: ${apiKey ? apiKey.length : 0} characters`);
  console.log(`   Starts with: ${apiKey ? apiKey.substring(0, 10) + '...' : 'N/A'}`);
  
  if (!apiKey) {
    console.log('❌ No OpenAI API key found in environment variables!');
    console.log('💡 Make sure OPENAI_API_KEY is set in your .env file');
    return;
  }
  
  try {
    console.log('\n🤖 Initializing OpenAI client...');
    const openai = new OpenAI({
      apiKey: apiKey,
    });
    
    console.log('✅ OpenAI client initialized successfully');
    
    console.log('\n📡 Testing API connection with a simple request...');
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: 'Say "Hello, API connection is working!" in a formal tone.'
        }
      ],
      max_tokens: 50,
      temperature: 0.1,
    });
    
    console.log('✅ API Request Successful!');
    console.log('📝 Response:', response.choices[0]?.message?.content);
    console.log('💰 Usage:', response.usage);
    
  } catch (error) {
    console.log('❌ API Request Failed!');
    console.log('🔍 Error Details:');
    console.log(`   Message: ${error.message}`);
    console.log(`   Status: ${error.status || 'N/A'}`);
    console.log(`   Code: ${error.code || 'N/A'}`);
    
    if (error.message.includes('401')) {
      console.log('\n💡 This looks like an authentication error. Check your API key.');
    } else if (error.message.includes('429')) {
      console.log('\n💡 This is a rate limit error. Your quota might be exceeded.');
    } else if (error.message.includes('quota')) {
      console.log('\n💡 This is a quota limit error. Check your OpenAI billing.');
    }
  }
}

testOpenAIConnection();