const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixTodayGameSet() {
  try {
    console.log('Fixing today\'s game set...');
    
    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    console.log(`Today: ${today.toISOString()}`);
    console.log(`Tomorrow: ${tomorrow.toISOString()}`);
    
    // Delete all game sets for today (they might be corrupted)
    const deleteResult = await prisma.dailyGameSet.deleteMany({
      where: {
        date: {
          gte: today,
          lt: tomorrow
        }
      }
    });
    
    console.log(`Deleted ${deleteResult.count} corrupted game sets for today`);
    
    // Get 10 AI texts and 10 human texts
    const aiTexts = await prisma.textEntry.findMany({
      where: { isAI: true },
      take: 10,
      orderBy: { id: 'asc' }
    });
    
    const humanTexts = await prisma.textEntry.findMany({
      where: { isAI: false },
      take: 10,
      orderBy: { id: 'asc' }
    });
    
    if (aiTexts.length < 10 || humanTexts.length < 10) {
      throw new Error(`Insufficient texts: AI=${aiTexts.length}, Human=${humanTexts.length}`);
    }
    
    console.log(`Found ${aiTexts.length} AI texts and ${humanTexts.length} human texts`);
    
    // Create entries with proper pairing: AI at even indices, Human at odd indices
    const entries = [];
    for (let i = 0; i < 10; i++) {
      entries.push({
        textEntryId: aiTexts[i].id,
        orderIndex: i * 2, // 0, 2, 4, 6, 8, 10, 12, 14, 16, 18
      });
      entries.push({
        textEntryId: humanTexts[i].id,
        orderIndex: i * 2 + 1, // 1, 3, 5, 7, 9, 11, 13, 15, 17, 19
      });
    }
    
    // Create new game set
    const gameSet = await prisma.dailyGameSet.create({
      data: {
        date: today,
        textEntries: {
          create: entries,
        },
      },
      include: {
        textEntries: {
          include: {
            textEntry: true,
          },
          orderBy: {
            orderIndex: 'asc',
          },
        },
      },
    });
    
    console.log(`Created new game set: ${gameSet.id}`);
    console.log(`Date: ${gameSet.date.toISOString()}`);
    console.log(`Entries: ${gameSet.textEntries.length}`);
    
    // Verify the pairing
    for (let i = 0; i < 10; i++) {
      const aiEntry = gameSet.textEntries[i * 2];
      const humanEntry = gameSet.textEntries[i * 2 + 1];
      
      console.log(`Pair ${i + 1}:`);
      console.log(`  AI (index ${aiEntry.orderIndex}): ${aiEntry.textEntry.isAI ? 'OK' : 'ERROR'}`);
      console.log(`  Human (index ${humanEntry.orderIndex}): ${!humanEntry.textEntry.isAI ? 'OK' : 'ERROR'}`);
    }
    
    console.log('Today\'s game set fixed successfully!');
    
  } catch (error) {
    console.error('Error fixing today\'s game set:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixTodayGameSet();