const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DIRECT_URL || process.env.DATABASE_URL,
        },
    },
});

async function checkDatabase() {
    try {
        console.log('DATABASE_URL loaded:', process.env.DATABASE_URL ? 'Yes' : 'No');
        if (process.env.DATABASE_URL) console.log('URL starts with:', process.env.DATABASE_URL.substring(0, 10));

        console.log('Checking for "bus" in PictureEntry...');
        const entries = await prisma.pictureEntry.findMany({
            where: {
                OR: [
                    { originalQuery: { contains: 'bus', mode: 'insensitive' } },
                    { searchQuery: { contains: 'bus', mode: 'insensitive' } }
                ]
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        console.log(`Found ${entries.length} entries matching "bus":`);
        entries.forEach(entry => {
            console.log(`- ID: ${entry.id}`);
            console.log(`  Query: ${entry.originalQuery || entry.searchQuery}`);
            console.log(`  IsAI: ${entry.isAI}`);
            console.log(`  Set: ${entry.setIndex}, Round: ${entry.roundIndex}`);
            console.log(`  Created: ${entry.createdAt}`);
        });

    } catch (error) {
        console.error('Error querying database:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkDatabase();
