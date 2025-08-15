const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDates() {
  const gameSets = await prisma.dailyGameSet.findMany({
    orderBy: { createdAt: 'desc' },
    take: 3,
    select: { id: true, date: true, createdAt: true }
  });
  
  console.log('Recent game sets:');
  gameSets.forEach(gs => {
    console.log(`ID: ${gs.id}, Date: ${gs.date.toISOString()}, Created: ${gs.createdAt.toISOString()}`);
  });
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  console.log(`Today should be: ${today.toISOString()}`);
  
  await prisma.$disconnect();
}

checkDates().catch(console.error);