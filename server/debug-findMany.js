require('dotenv').config({ override: true });
const { PrismaClient } = require('@prisma/client');

async function debug() {
    const prisma = new PrismaClient();
    try {
        console.log('Connecting...');
        await prisma.$connect();

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

        console.log('Running findMany...');
        const gameSets = await prisma.dailyPictureGameSet.findMany({
            where: {
                date: {
                    gte: today,
                    lt: tomorrow,
                },
            },
            include: {
                pictureEntries: {
                    select: {
                        orderIndex: true,
                        pictureEntry: {
                            select: {
                                id: true,
                                isAI: true,
                                // imageUrl is excluded
                            }
                        }
                    },
                    orderBy: {
                        orderIndex: 'asc',
                    },
                },
            },
        });
        console.log('Success:', JSON.stringify(gameSets, null, 2));
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

debug();
