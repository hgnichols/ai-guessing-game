import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { DailyPictureGameService } from './src/services/DailyPictureGameService';

// Force load .env from current directory
const envPath = path.resolve(process.cwd(), '.env');
console.log('Loading .env from:', envPath);
const result = dotenv.config({ path: envPath, override: true });

if (result.error) {
    console.error('Error loading .env:', result.error);
}

const url = process.env.DATABASE_URL;
console.log('DEBUG: DATABASE_URL is:', url ? url.replace(/:[^:@]*@/, ':****@') : 'undefined');

async function verifyRotation() {
    const prisma = new PrismaClient();
    const service = new DailyPictureGameService(prisma);

    try {
        console.log('🧪 Starting Rotation Verification...');

        // 1. Generate for Day 0
        const date1 = new Date('2025-01-01'); // Arbitrary date
        console.log(`\n📅 Generating Set 1 for ${date1.toDateString()}...`);
        const set1 = await service.generateDailyPictureGameSet(date1);

        if (!set1) throw new Error('Failed to generate Set 1');

        // Fetch entries to get IDs
        const entries1 = await prisma.dailyPictureGameSetEntry.findMany({
            where: { dailyPictureGameSetId: set1.id },
            include: { pictureEntry: true },
            orderBy: { orderIndex: 'asc' }
        });

        const ids1 = entries1.map(e => e.pictureEntry.id);
        console.log('Set 1 Picture IDs:', ids1);

        // 2. Generate for Day 5 (Same rotation index)
        const date2 = new Date('2025-01-06'); // 5 days later
        console.log(`\n📅 Generating Set 2 for ${date2.toDateString()} (Should reuse images)...`);
        const set2 = await service.generateDailyPictureGameSet(date2);

        if (!set2) throw new Error('Failed to generate Set 2');

        // Fetch entries to get IDs
        const entries2 = await prisma.dailyPictureGameSetEntry.findMany({
            where: { dailyPictureGameSetId: set2.id },
            include: { pictureEntry: true },
            orderBy: { orderIndex: 'asc' }
        });

        const ids2 = entries2.map(e => e.pictureEntry.id);
        console.log('Set 2 Picture IDs:', ids2);

        // 3. Compare
        let allMatch = true;
        if (ids1.length !== ids2.length) {
            console.error('❌ Mismatch in number of entries!');
            allMatch = false;
        } else {
            for (let i = 0; i < ids1.length; i++) {
                if (ids1[i] !== ids2[i]) {
                    console.error(`❌ Mismatch at index ${i}: ${ids1[i]} vs ${ids2[i]}`);
                    allMatch = false;
                }
            }
        }

        if (allMatch) {
            console.log('\n✅ SUCCESS: Picture IDs match! Database entries are being reused.');
        } else {
            console.error('\n❌ FAILURE: Picture IDs do not match. Duplicates are being created.');
        }

    } catch (error) {
        console.error('❌ Error during verification:', error);
    } finally {
        await prisma.$disconnect();
    }
}

verifyRotation();
