const { PrismaClient } = require('@prisma/client');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository');
const { ContentGenerationService } = require('./dist/services/ContentGenerationService');

async function testContentGeneration() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🧪 Testing Content Generation Service...\n');
    
    // Initialize repository and service
    const textRepository = new PrismaTextRepository(prisma);
    const contentService = new ContentGenerationService(textRepository);
    
    // Test scraping human content
    console.log('1️⃣ Testing web scraping...');
    const scrapedTexts = await contentService.scrapeHumanContent();
    console.log(`   ✅ Scraped ${scrapedTexts.length} human texts from the internet`);
    
    if (scrapedTexts.length > 0) {
      console.log(`   📝 Sample scraped text: "${scrapedTexts[0]}"`);
    }
    
    console.log('\n2️⃣ Testing content pair generation...');
    
    // Generate 3 content pairs for testing
    const { humanTexts, aiTexts } = await contentService.generateContentPairs(3);
    
    console.log(`   ✅ Generated ${humanTexts.length} human texts and ${aiTexts.length} AI texts`);
    
    // Display the generated pairs
    console.log('\n📊 Generated Content Pairs:');
    console.log('=' .repeat(80));
    
    for (let i = 0; i < Math.min(humanTexts.length, aiTexts.length); i++) {
      console.log(`\nPair ${i + 1}:`);
      console.log(`👤 Human: "${humanTexts[i].content}"`);
      console.log(`🤖 AI:    "${aiTexts[i].content}"`);
      console.log('-'.repeat(80));
    }
    
    console.log('\n🎉 Content generation test completed successfully!');
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testContentGeneration();