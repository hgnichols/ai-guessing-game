const { PrismaClient } = require('@prisma/client');

async function forceNewGameSet() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Deleting existing daily game sets and user results...');
    
    // Delete user results first (due to foreign key constraints)
    await prisma.userGameResult.deleteMany({});
    console.log('Deleted all user game results');
    
    // Delete daily game set entries
    await prisma.dailyGameSetEntry.deleteMany({});
    console.log('Deleted all daily game set entries');
    
    // Delete daily game sets
    await prisma.dailyGameSet.deleteMany({});
    console.log('Deleted all daily game sets');
    
    console.log('✅ Successfully cleared all existing game data');
    console.log('The next API call will generate a fresh game set with unique texts');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

forceNewGameSet();