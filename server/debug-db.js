require('dotenv').config({ override: true });
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

async function debug() {
    const prisma = new PrismaClient();
    try {
        console.log('Connecting to DB...');
        await prisma.$connect();
        console.log('Connected.');

        console.log('Creating DailyPictureGameSet...');
        const result = await prisma.dailyPictureGameSet.create({
            data: {
                date: new Date(),
                challengeTargetScore: 4
            }
        });
        console.log('Success:', result);
        fs.writeFileSync('debug-success.json', JSON.stringify(result, null, 2));
    } catch (error) {
        console.error('Error:', error);
        const errorObj = {
            message: error.message,
            code: error.code,
            meta: error.meta,
            stack: error.stack,
            name: error.name
        };
        fs.writeFileSync('debug-error.json', JSON.stringify(errorObj, null, 2));
    } finally {
        await prisma.$disconnect();
    }
}

debug();
