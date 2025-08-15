const { ContentGenerationService } = require('./dist/services/ContentGenerationService.js');
const { PrismaTextRepository } = require('./dist/repositories/PrismaTextRepository.js');
const { PrismaClient } = require('@prisma/client');

async function test() {
  const prisma = new PrismaClient();
  const textRepo = new PrismaTextRepository(prisma);
  const contentService = new ContentGenerationService(textRepo);
  
  console.log('🧪 Testing improved content generation with structured sources...');
  await contentService.testContentGeneration();
  
  await prisma.$disconnect();
}

test().catch(console.error);