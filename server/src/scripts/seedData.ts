import { PrismaClient } from '../generated/prisma';
import { PrismaTextRepository } from '../repositories/PrismaTextRepository';
import { TextService } from '../services/TextService';
import { CreateTextEntryDto } from '../types/text';

const prisma = new PrismaClient();

const sampleTexts: CreateTextEntryDto[] = [
  // AI-generated texts
  {
    content: "The quantum computer processed the data with unprecedented efficiency, solving complex algorithms in mere seconds.",
    isAI: true
  },
  {
    content: "Machine learning algorithms have revolutionized the way we approach data analysis and pattern recognition.",
    isAI: true
  },
  {
    content: "The artificial neural network demonstrated remarkable capabilities in image classification tasks.",
    isAI: true
  },
  {
    content: "Blockchain technology offers decentralized solutions for secure data management and transaction processing.",
    isAI: true
  },
  {
    content: "The autonomous vehicle navigated through traffic using advanced sensor fusion and real-time decision making.",
    isAI: true
  },
  
  // Human-written texts
  {
    content: "I love the smell of coffee in the morning - it's like a warm hug for my soul.",
    isAI: false
  },
  {
    content: "My grandmother's apple pie recipe has been passed down through three generations, and it still tastes like home.",
    isAI: false
  },
  {
    content: "The sunset painted the sky in brilliant oranges and purples, reminding me why I chose to live by the ocean.",
    isAI: false
  },
  {
    content: "After a long day at work, there's nothing better than curling up with a good book and a cup of tea.",
    isAI: false
  },
  {
    content: "My dog has this funny habit of tilting his head whenever I ask him a question, as if he's really trying to understand.",
    isAI: false
  },
  {
    content: "The old bookstore on Main Street has character that you just can't find in modern chain stores.",
    isAI: false
  },
  {
    content: "I still remember the excitement I felt when I got my first bicycle - the freedom was intoxicating.",
    isAI: false
  },
  {
    content: "There's something magical about the first snowfall of winter, how it transforms the familiar into something wonderous.",
    isAI: false
  },
  {
    content: "My mother's laugh is infectious - it can light up an entire room and make everyone smile.",
    isAI: false
  },
  {
    content: "The local farmer's market on Saturday mornings is where our community truly comes alive.",
    isAI: false
  }
];

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');
    
    // Initialize repository and service
    const textRepository = new PrismaTextRepository(prisma);
    const textService = new TextService(textRepository);
    
    // Check if data already exists
    const existingEntries = await textService.getAllTextEntries();
    
    if (existingEntries.length > 0) {
      console.log(`Database already contains ${existingEntries.length} text entries. Skipping seed.`);
      return;
    }
    
    // Create text entries
    console.log('Creating text entries...');
    for (const textData of sampleTexts) {
      try {
        await textService.createTextEntry(textData);
        console.log(`Created ${textData.isAI ? 'AI' : 'human'} text entry`);
      } catch (error) {
        console.error(`Error creating text entry:`, error);
      }
    }
    
    // Display statistics
    const stats = await textService.getStatistics();
    console.log('\n=== Seeding Complete ===');
    console.log(`Total text entries: ${stats.totalTextEntries}`);
    console.log(`AI entries: ${stats.totalAIEntries}`);
    console.log(`Human entries: ${stats.totalHumanEntries}`);
    
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedDatabase();