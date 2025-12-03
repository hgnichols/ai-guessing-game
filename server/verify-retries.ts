import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PictureContentService } from './src/services/PictureContentService';

// Force load .env from current directory
const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath, override: true });

async function verifyRetries() {
    const prisma = new PrismaClient();
    const service = new PictureContentService(prisma);

    console.log('🧪 Testing Retry Logic...\n');

    try {
        // Test 1: Operation succeeds immediately
        console.log('Test 1: Operation succeeds immediately');
        await (service as any).retryOperation(async () => {
            console.log('  - Operation called');
            return 'success';
        }, 'Test 1');
        console.log('✅ Test 1 Passed\n');

        // Test 2: Operation fails twice then succeeds
        console.log('Test 2: Operation fails twice then succeeds');
        let attempts = 0;
        await (service as any).retryOperation(async () => {
            attempts++;
            console.log(`  - Operation called (Attempt ${attempts})`);
            if (attempts < 3) {
                throw new Error('Simulated failure');
            }
            return 'success';
        }, 'Test 2');
        console.log('✅ Test 2 Passed\n');

        // Test 3: Operation always fails
        console.log('Test 3: Operation always fails (Max retries 3)');
        try {
            await (service as any).retryOperation(async () => {
                console.log('  - Operation called');
                throw new Error('Persistent failure');
            }, 'Test 3');
            console.error('❌ Test 3 Failed: Should have thrown error');
        } catch (error) {
            console.log('✅ Test 3 Passed: Caught expected error:', (error as Error).message);
        }

    } catch (error) {
        console.error('❌ Verification failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

verifyRetries();
