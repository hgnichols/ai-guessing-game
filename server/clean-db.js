const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DIRECT_URL || process.env.DATABASE_URL,
        },
    },
});

async function cleanDatabase() {
    try {
        console.log('🧹 Cleaning up bad "bus" entries...');

        // Find entries with "bus" in the query AND null setIndex/roundIndex
        // These are the ones created by the outdated code
        const badEntries = await prisma.pictureEntry.findMany({
            where: {
                OR: [
                    { originalQuery: { contains: 'bus', mode: 'insensitive' } },
                    { searchQuery: { contains: 'bus', mode: 'insensitive' } }
                ],
                setIndex: null,
                roundIndex: null
            }
        });

        console.log(`Found ${badEntries.length} bad entries to delete.`);

        if (badEntries.length > 0) {
            const ids = badEntries.map(e => e.id);

            // Delete them
            const result = await prisma.pictureEntry.deleteMany({
                where: {
                    id: { in: ids }
                }
            });

            console.log(`✅ Deleted ${result.count} entries.`);
        } else {
            console.log('No bad entries found.');
        }

    } catch (error) {
        console.error('❌ Error cleaning database:', error);
    } finally {
        await prisma.$disconnect();
    }
}

cleanDatabase();
