
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function debugId() {
    const id = 'cmis4w53p000114fptvfr0vxg';
    console.log(`🔍 Checking for ID: "${id}"`);

    const entry = await prisma.pictureEntry.findUnique({
        where: { id: id }
    });

    if (entry) {
        console.log('✅ Found entry:', entry);
    } else {
        console.log('❌ Entry not found.');
    }

    await prisma.$disconnect();
}

debugId();
