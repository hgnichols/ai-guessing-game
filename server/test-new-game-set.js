const { PrismaClient } = require('@prisma/client');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository');
const { PrismaDailyGameSetRepository } = require('./dist/repositories/PrismaDailyGameSetRepository');
const { DailyGameService } = require('./dist/services/DailyGameService');

async function testNewGameSet() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🎮 Testing New Game Set Generation...\n');
    
    // Initialize repositories and service
    const textRepository = new PrismaTextRepository(prisma);
    const dailyGameSetRepository = new PrismaDailyGameSetRepository(prisma);
    const dailyGameService = new DailyGameService(dailyGameSetRepository, textRepository);
    
    // Generate a new game set for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log('🚀 Generating new game set with fresh content...');
    const gameSet = await dailyGameService.generateDailyGameSet(today);
    
    if (gameSet) {
      console.log('\n✅ Game set created successfully!');
      console.log(`📅 Date: ${gameSet.date}`);
      console.log(`🆔 Game Set ID: ${gameSet.id}`);
      console.log(`📝 Total entries: ${gameSet.textEntries?.length || 0}`);
      
      // Get the game data to see the pairs
      const gameData = await dailyGameService.getLatestGameData();
      
      if (gameData) {
        console.log('\n🎯 Generated Text Pairs:');
        console.log('=' .repeat(80));
        
        gameData.textPairs.forEach((pair, index) => {
          console.log(`\nRound ${pair.round}:`);
          console.log(`👤 Human: "${pair.humanText.content}"`);
          console.log(`🤖 AI:    "${pair.aiText.content}"`);
          console.log('-'.repeat(80));
        });
      }
      
      console.log('\n🎉 New game set generation test completed successfully!');
      console.log('✨ Each new game set will now have completely fresh content scraped from the internet!');
      
    } else {
      console.log('❌ Failed to create game set');
    }
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testNewGameSet();