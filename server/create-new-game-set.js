require('dotenv').config({ override: true });
const { PrismaClient } = require('@prisma/client');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository');
const { PrismaDailyGameSetRepository } = require('./dist/repositories/PrismaDailyGameSetRepository');
const { DailyGameService } = require('./dist/services/DailyGameService');

function parseArguments() {
  const args = process.argv.slice(2);
  const params = {
    contentPairCount: 12,
    challengeTargetScore: 8
  };

  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--content-pairs' && i + 1 < args.length) {
      const count = parseInt(args[i + 1]);
      if (isNaN(count) || count <= 0) {
        console.error(`❌ Invalid content pair count: ${args[i + 1]}. Must be a positive number.`);
        process.exit(1);
      }
      params.contentPairCount = count;
      i++; // Skip next argument as it's the count value
    } else if (arg === '--target-score' && i + 1 < args.length) {
      const score = parseInt(args[i + 1]);
      if (isNaN(score) || score <= 0) {
        console.error(`❌ Invalid target score: ${args[i + 1]}. Must be a positive number.`);
        process.exit(1);
      }
      params.challengeTargetScore = score;
      i++; // Skip next argument as it's the score value
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
🎮 Create New Game Set Script

Usage: node create-new-game-set.js [options]

Options:
  --content-pairs <number>   Number of content pairs to generate (default: 12)
  --target-score <number>    Challenge target score (default: 8)
  --help, -h                 Show this help message

Examples:
  node create-new-game-set.js
  node create-new-game-set.js --content-pairs 15 --target-score 10
  node create-new-game-set.js --content-pairs 20
      `);
      process.exit(0);
    } else if (arg.startsWith('--')) {
      console.error(`❌ Unknown option: ${arg}. Use --help for usage information.`);
      process.exit(1);
    }
  }

  return params;
}

async function createNewGameSet() {
  const prisma = new PrismaClient();

  try {
    console.log('🚀 Creating new game set with fresh scraped content...');

    // Parse command line arguments
    const { contentPairCount, challengeTargetScore } = parseArguments();

    // Create a new game set for the current time
    const now = new Date();

    console.log('📋 Configuration:');
    console.log(`   📅 Date: ${now.toISOString()}`);
    console.log(`   📝 Content pairs: ${contentPairCount}`);
    console.log(`   🎯 Target score: ${challengeTargetScore}`);
    console.log('');

    // Initialize repositories and service
    const textRepository = new PrismaTextRepository(prisma);
    const dailyGameSetRepository = new PrismaDailyGameSetRepository(prisma);
    const dailyGameService = new DailyGameService(dailyGameSetRepository, textRepository);

    // Initialize Picture Game Service
    const { DailyPictureGameService } = require('./dist/services/DailyPictureGameService');
    const dailyPictureGameService = new DailyPictureGameService(prisma);

    console.log(`📅 Generating game set for: ${now.toDateString()}`);
    console.log('🔍 This will scrape fresh content from Wikipedia, BBC News, arXiv, Hacker News, and Reddit...\n');

    // Generate Text Game
    const gameSet = await dailyGameService.generateDailyGameSet(now, contentPairCount, challengeTargetScore);

    if (gameSet) {
      console.log('\n✅ New TEXT game set created successfully!');
      console.log(`🆔 Game set ID: ${gameSet.id}`);
    } else {
      console.log('❌ Failed to create new TEXT game set');
    }

    // Generate Picture Game
    console.log('\n🖼️ Generating PICTURE game set...');
    const pictureGameSet = await dailyPictureGameService.generateDailyPictureGameSet(now, 5); // 5 rounds

    if (pictureGameSet) {
      console.log('✅ New PICTURE game set created successfully!');
      console.log(`🆔 Game set ID: ${pictureGameSet.id}`);
    } else {
      console.log('❌ Failed to create new PICTURE game set');
    }

    if (gameSet && pictureGameSet) {
      console.log('\n🎉 SUCCESS! Both game sets created.');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createNewGameSet();