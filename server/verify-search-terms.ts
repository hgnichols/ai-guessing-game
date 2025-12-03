import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PictureContentService } from './src/services/PictureContentService';

// Force load .env from current directory
const envPath = path.resolve(process.cwd(), '.env');
console.log('Loading .env from:', envPath);
dotenv.config({ path: envPath, override: true });

async function verifySearchTerms() {
    const prisma = new PrismaClient();
    const service = new PictureContentService(prisma);

    console.log('🧪 Testing Search Term Generation Diversity...\n');

    try {
        for (let i = 0; i < 10; i++) {
            // Access private method using any cast
            const query = await (service as any).generateSearchQuery();
            console.log(`${i + 1}. ${query}`);
        }
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

verifySearchTerms();
