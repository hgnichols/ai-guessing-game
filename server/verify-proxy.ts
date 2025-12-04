
import 'dotenv/config';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyProxy() {
    try {
        console.log('🔍 Finding a picture entry...');
        const entry = await prisma.pictureEntry.findFirst({
            where: {
                imageUrl: {
                    startsWith: 'http'
                }
            }
        });

        if (!entry) {
            console.error('❌ No picture entry found with an HTTP URL.');
            return;
        }

        console.log(`✅ Found entry: ${entry.id} (${entry.imageUrl})`);

        const url = `http://localhost:3001/api/images/${entry.id}`;
        console.log(`🚀 Requesting: ${url}`);

        const response = await axios.get(url, {
            responseType: 'arraybuffer'
        });

        console.log(`Response Status: ${response.status}`);
        console.log(`Content-Type: ${response.headers['content-type']}`);
        console.log(`Content-Length: ${response.data.length} bytes`);

        if (response.status === 200 && response.headers['content-type']?.startsWith('image/')) {
            console.log('✅ verification SUCCESS: Image proxied successfully.');
        } else {
            console.error('❌ verification FAILED: Invalid response.');
        }

    } catch (error) {
        console.error('❌ Verification failed:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data.toString());
        }
    } finally {
        await prisma.$disconnect();
    }
}

verifyProxy();
