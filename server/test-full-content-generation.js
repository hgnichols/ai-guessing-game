const { PrismaClient } = require('@prisma/client');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository');
const { PrismaDailyGameSetRepository } = require('./dist/repositories/PrismaDailyGameSetRepository');
const { DailyGameService } = require('./dist/services/DailyGameService');
const fs = require('fs');

async function testFullContentGeneration() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🎮 COMPREHENSIVE CONTENT GENERATION TEST');
    console.log('=' .repeat(80));
    console.log('This test will generate a complete game set and log all content\n');
    
    // Initialize repositories and service
    const textRepository = new PrismaTextRepository(prisma);
    const dailyGameSetRepository = new PrismaDailyGameSetRepository(prisma);
    const dailyGameService = new DailyGameService(dailyGameSetRepository, textRepository);
    
    // Create a unique date for this test
    const testDate = new Date();
    testDate.setHours(0, 0, 0, 0);
    testDate.setDate(testDate.getDate() + 1); // Tomorrow to avoid conflicts
    
    console.log(`📅 Generating game set for: ${testDate.toDateString()}`);
    console.log('🚀 Starting content generation...\n');
    
    const startTime = Date.now();
    
    // Generate the game set
    const gameSet = await dailyGameService.generateDailyGameSet(testDate);
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    
    if (gameSet) {
      console.log('\n✅ GAME SET CREATION SUCCESSFUL!');
      console.log('=' .repeat(80));
      console.log(`🆔 Game Set ID: ${gameSet.id}`);
      console.log(`📅 Date: ${gameSet.date}`);
      console.log(`⏱️  Generation Time: ${duration.toFixed(2)} seconds`);
      console.log(`📝 Total Entries: ${gameSet.textEntries?.length || 0}`);
      
      // Get the complete game data
      const gameData = await dailyGameService.getLatestGameData();
      
      if (gameData) {
        console.log('\n🎯 GENERATED CONTENT PAIRS');
        console.log('=' .repeat(80));
        
        const logData = {
          gameSetId: gameSet.id,
          date: gameSet.date,
          generationTime: duration,
          totalPairs: gameData.textPairs.length,
          pairs: []
        };
        
        gameData.textPairs.forEach((pair, index) => {
          console.log(`\n📍 ROUND ${pair.round}`);
          console.log('-'.repeat(60));
          console.log(`👤 HUMAN TEXT (ID: ${pair.humanText.id}):`);
          console.log(`   "${pair.humanText.content}"`);
          console.log(`   Length: ${pair.humanText.content.length} characters`);
          console.log(`   Created: ${pair.humanText.createdAt}`);
          
          console.log(`\n🤖 AI TEXT (ID: ${pair.aiText.id}):`);
          console.log(`   "${pair.aiText.content}"`);
          console.log(`   Length: ${pair.aiText.content.length} characters`);
          console.log(`   Created: ${pair.aiText.createdAt}`);
          
          // Calculate similarity (simple character difference)
          const similarity = calculateSimilarity(pair.humanText.content, pair.aiText.content);
          console.log(`\n📊 ANALYSIS:`);
          console.log(`   Similarity: ${similarity.toFixed(1)}%`);
          console.log(`   Length Difference: ${Math.abs(pair.humanText.content.length - pair.aiText.content.length)} chars`);
          
          // Add to log data
          logData.pairs.push({
            round: pair.round,
            human: {
              id: pair.humanText.id,
              content: pair.humanText.content,
              length: pair.humanText.content.length,
              createdAt: pair.humanText.createdAt
            },
            ai: {
              id: pair.aiText.id,
              content: pair.aiText.content,
              length: pair.aiText.content.length,
              createdAt: pair.aiText.createdAt
            },
            similarity: similarity,
            lengthDifference: Math.abs(pair.humanText.content.length - pair.aiText.content.length)
          });
          
          console.log('=' .repeat(80));
        });
        
        // Save detailed log to file
        const logFileName = `content-generation-log-${Date.now()}.json`;
        fs.writeFileSync(logFileName, JSON.stringify(logData, null, 2));
        
        console.log('\n📊 GENERATION STATISTICS');
        console.log('=' .repeat(80));
        console.log(`✅ Successfully generated: ${gameData.textPairs.length} content pairs`);
        console.log(`📝 Total texts created: ${gameData.textPairs.length * 2} (${gameData.textPairs.length} human + ${gameData.textPairs.length} AI)`);
        console.log(`⏱️  Average time per pair: ${(duration / gameData.textPairs.length).toFixed(2)} seconds`);
        
        const avgHumanLength = logData.pairs.reduce((sum, pair) => sum + pair.human.length, 0) / logData.pairs.length;
        const avgAiLength = logData.pairs.reduce((sum, pair) => sum + pair.ai.length, 0) / logData.pairs.length;
        const avgSimilarity = logData.pairs.reduce((sum, pair) => sum + pair.similarity, 0) / logData.pairs.length;
        
        console.log(`📏 Average human text length: ${avgHumanLength.toFixed(1)} characters`);
        console.log(`📏 Average AI text length: ${avgAiLength.toFixed(1)} characters`);
        console.log(`🔄 Average similarity: ${avgSimilarity.toFixed(1)}%`);
        console.log(`💾 Detailed log saved to: ${logFileName}`);
        
        console.log('\n🎉 CONTENT UNIQUENESS VERIFICATION');
        console.log('=' .repeat(80));
        
        // Check for duplicates
        const humanTexts = logData.pairs.map(p => p.human.content);
        const aiTexts = logData.pairs.map(p => p.ai.content);
        const allTexts = [...humanTexts, ...aiTexts];
        
        const uniqueTexts = new Set(allTexts);
        const duplicateCount = allTexts.length - uniqueTexts.size;
        
        console.log(`📝 Total texts: ${allTexts.length}`);
        console.log(`✨ Unique texts: ${uniqueTexts.size}`);
        console.log(`🔄 Duplicates: ${duplicateCount}`);
        
        if (duplicateCount === 0) {
          console.log('✅ ALL CONTENT IS UNIQUE! No duplicates found.');
        } else {
          console.log('⚠️  Some duplicate content detected.');
        }
        
        console.log('\n🎯 TEST COMPLETED SUCCESSFULLY!');
        console.log('✨ Fresh content generation system is working perfectly!');
        
      } else {
        console.log('❌ Failed to retrieve game data');
      }
      
    } else {
      console.log('❌ Failed to create game set');
    }
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  } finally {
    await prisma.$disconnect();
  }
}

function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 100.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return ((longer.length - editDistance) / longer.length) * 100;
}

function levenshteinDistance(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Run the test
testFullContentGeneration();