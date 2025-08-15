const { PrismaClient } = require('@prisma/client');
const { PrismaDailyGameSetRepository } = require('./dist/repositories/PrismaDailyGameSetRepository');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository');
const { DailyGameService } = require('./dist/services/DailyGameService');

async function testNewGameSet() {
  const prisma = new PrismaClient();
  
  try {
    // Delete existing daily game sets to force creation of new one
    console.log('Deleting existing daily game sets...');
    await prisma.dailyGameSet.deleteMany({});
    
    // Create repositories and service
    const dailyGameSetRepo = new PrismaDailyGameSetRepository(prisma);
    const textRepo = new PrismaTextRepository(prisma);
    const dailyGameService = new DailyGameService(dailyGameSetRepo, textRepo);
    
    // Generate new game set
    console.log('Generating new daily game set...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const gameSet = await dailyGameService.generateDailyGameSet(today);
    
    if (gameSet) {
      console.log('New game set created successfully!');
      console.log('Game set ID:', gameSet.id);
      
      // Get the game data to verify uniqueness
      const gameData = await dailyGameService.getLatestGameData();
      if (gameData) {
        console.log('Text pairs count:', gameData.textPairs.length);
        
        // Check for duplicates
        const allTexts = [];
        gameData.textPairs.forEach((pair, index) => {
          allTexts.push({ round: index + 1, type: 'AI', content: pair.aiText.content, id: pair.aiText.id });
          allTexts.push({ round: index + 1, type: 'Human', content: pair.humanText.content, id: pair.humanText.id });
        });
        
        const uniqueIds = new Set(allTexts.map(t => t.id));
        const uniqueContents = new Set(allTexts.map(t => t.content));
        
        console.log('Total texts:', allTexts.length);
        console.log('Unique IDs:', uniqueIds.size);
        console.log('Unique contents:', uniqueContents.size);
        
        if (uniqueIds.size !== allTexts.length) {
          console.log('❌ DUPLICATE IDs FOUND!');
          const duplicateIds = allTexts.filter((text, index, arr) => 
            arr.findIndex(t => t.id === text.id) !== index
          );
          console.log('Duplicate IDs:', duplicateIds);
        } else {
          console.log('✅ All text IDs are unique');
        }
        
        if (uniqueContents.size !== allTexts.length) {
          console.log('❌ DUPLICATE CONTENTS FOUND!');
          const duplicateContents = allTexts.filter((text, index, arr) => 
            arr.findIndex(t => t.content === text.content) !== index
          );
          console.log('Duplicate contents:', duplicateContents);
        } else {
          console.log('✅ All text contents are unique');
        }
      }
    } else {
      console.log('Failed to create game set');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testNewGameSet();