
import { PrismaClient } from '@prisma/client';
import { DailyPictureGameService } from './src/services/DailyPictureGameService';

async function main() {
    const prisma = new PrismaClient();
    const service = new DailyPictureGameService(prisma);
    const now = new Date();
    console.log('Generating for', now);
    const gameSet = await service.generateDailyPictureGameSet(now, 5);
    if (gameSet) {
        console.log('Created Game Set:', gameSet.id);
        console.log('Target Score:', gameSet.challengeTargetScore);
    } else {
        console.log('Failed to create game set');
    }
    await prisma.$disconnect();
}
main();
