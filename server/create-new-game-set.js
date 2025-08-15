const { PrismaClient } = require('@prisma/client');

async function createNewGameSet() {
  const prisma = new PrismaClient();
  
  try {
    // Create a new game set for today to test the new logic
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log('Creating new game set for:', today.toISOString());
    
    // Get 10 random AI texts and 10 random human texts
    const aiTexts = await prisma.textEntry.findMany({
      where: { isAI: true },
      take: 10,
      orderBy: { createdAt: 'desc' }
    });
    
    const humanTexts = await prisma.textEntry.findMany({
      where: { isAI: false },
      take: 10,
      orderBy: { createdAt: 'desc' }
    });
    
    if (aiTexts.length < 10 || humanTexts.length < 10) {
      console.error('Not enough texts in database!', {
        aiCount: aiTexts.length,
        humanCount: humanTexts.length
      });
      return;
    }
    
    // Shuffle the arrays
    const shuffleArray = (array) => {
      const shuffled = [...array];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    };
    
    const shuffledAiTexts = shuffleArray(aiTexts);
    const shuffledHumanTexts = shuffleArray(humanTexts);
    
    // Create entries with proper pairing
    const entries = [];
    for (let i = 0; i < 10; i++) {
      entries.push({
        textEntryId: shuffledAiTexts[i].id,
        orderIndex: i * 2, // 0, 2, 4, 6, 8, 10, 12, 14, 16, 18
      });
      entries.push({
        textEntryId: shuffledHumanTexts[i].id,
        orderIndex: i * 2 + 1, // 1, 3, 5, 7, 9, 11, 13, 15, 17, 19
      });
    }
    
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
    
    console.log('✅ New game set created successfully!');
    console.log('Game set ID:', gameSet.id);
    console.log('Date:', gameSet.date);
    console.log('Total entries:', gameSet.textEntries.length);
    
    // Verify the pairing structure
    console.log('\nVerifying pairing structure:');
    for (let i = 0; i < 10; i++) {
      const aiEntry = gameSet.textEntries[i * 2];
      const humanEntry = gameSet.textEntries[i * 2 + 1];
      
      console.log(`Round ${i + 1}:`);
      console.log(`  AI (index ${aiEntry.orderIndex}): ${aiEntry.textEntry.isAI ? '✅' : '❌'} - "${aiEntry.textEntry.content.substring(0, 50)}..."`);
      console.log(`  Human (index ${humanEntry.orderIndex}): ${!humanEntry.textEntry.isAI ? '✅' : '❌'} - "${humanEntry.textEntry.content.substring(0, 50)}..."`);
    }
    
    // Check for duplicates
    const allIds = gameSet.textEntries.map(entry => entry.textEntry.id);
    const uniqueIds = new Set(allIds);
    
    if (uniqueIds.size === allIds.length) {
      console.log('\n✅ All texts are unique!');
    } else {
      console.log('\n❌ Duplicate texts found!');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createNewGameSet();