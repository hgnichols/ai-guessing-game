import { DatabaseConnection } from '../config/database';
import { MongoTextRepository } from '../repositories/MongoTextRepository';
import { TextService } from '../services/TextService';
import { CreateTextPairDto } from '../types/text';

const seedTextPairs: CreateTextPairDto[] = [
  {
    aiContent: "The sunset painted the sky with hues of orange and purple, casting long shadows across the landscape as day surrendered to night.",
    humanContent: "The sun sank below the horizon, turning the clouds pink and orange. The shadows grew longer as darkness began to take over.",
    category: "Nature Description"
  },
  {
    aiContent: "The quantum computer processes information using qubits, which can exist in multiple states simultaneously due to quantum superposition.",
    humanContent: "Quantum computers use qubits instead of regular bits. These qubits can be in different states at the same time, which makes them powerful.",
    category: "Technology"
  },
  {
    aiContent: "The recipe calls for precisely 225 grams of flour, 150 grams of butter, and 100 grams of sugar to achieve the optimal texture and flavor profile.",
    humanContent: "You'll need about a cup of flour, a stick of butter, and half a cup of sugar. Mix them together until the dough feels right.",
    category: "Cooking"
  },
  {
    aiContent: "The economic implications of the policy shift are multifaceted, potentially leading to a 2.3% increase in GDP while simultaneously addressing inflationary pressures through strategic market interventions.",
    humanContent: "The new policy could help the economy grow by about 2% and might help with inflation too, though we'll need to keep an eye on the markets.",
    category: "Economics"
  },
  {
    aiContent: "The protagonist's internal conflict manifests through recurring motifs of water and reflection, symbolizing the duality of self-perception versus external reality.",
    humanContent: "The main character struggles with how they see themselves versus how others see them. The author uses water and mirrors throughout the story to show this.",
    category: "Literature"
  },
  {
    aiContent: "The neural network architecture incorporates multiple convolutional layers followed by max pooling, resulting in a feature extraction pipeline that achieves 97.8% accuracy on the benchmark dataset.",
    humanContent: "We built a neural network with several layers that process the images step by step. It's pretty accurate - it gets the right answer about 98% of the time when we test it.",
    category: "Artificial Intelligence"
  },
  {
    aiContent: "The historical significance of the treaty cannot be overstated, as it reconfigured geopolitical boundaries and established precedents for international diplomacy that persist in contemporary global relations.",
    humanContent: "This treaty was really important in history. It changed country borders and set up rules for how countries deal with each other that we still use today.",
    category: "History"
  },
  {
    aiContent: "The architectural design integrates biophilic elements with sustainable materials, creating a harmonious balance between aesthetic appeal and environmental consciousness.",
    humanContent: "The building's design brings in natural elements like plants and light, while using eco-friendly materials. It looks beautiful but is also good for the environment.",
    category: "Architecture"
  },
  {
    aiContent: "The pharmaceutical compound demonstrates significant efficacy in clinical trials, with a 78% reduction in symptom severity observed across the patient cohort over a 12-week treatment period.",
    humanContent: "The new medicine worked really well in our tests. Most patients felt about 80% better after taking it for three months.",
    category: "Medicine"
  },
  {
    aiContent: "The astronomical phenomenon occurs when celestial bodies align in a specific configuration, creating gravitational perturbations that influence tidal patterns and electromagnetic field variations.",
    humanContent: "When the planets line up in a certain way, it affects the gravity between them. This can change the tides and even mess with magnetic fields a bit.",
    category: "Astronomy"
  },
  {
    aiContent: "The psychological study reveals that cognitive biases significantly impact decision-making processes, with participants exhibiting a 65% tendency toward confirmation bias when presented with contradictory evidence.",
    humanContent: "Our research shows that people's thinking patterns really affect how they make choices. Most people tend to ignore information that goes against what they already believe.",
    category: "Psychology"
  },
  {
    aiContent: "The biodiversity assessment indicates that the ecosystem supports 247 distinct species, with endemic flora comprising 23% of the total botanical inventory documented within the protected habitat.",
    humanContent: "We found 247 different types of plants and animals living in this area. About a quarter of the plants we discovered don't exist anywhere else in the world.",
    category: "Biology"
  }
];

export async function seedDatabase(): Promise<void> {
  try {
    console.log('Starting database seeding...');

    // Connect to database
    const dbConnection = DatabaseConnection.getInstance();
    await dbConnection.connect({
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
      dbName: process.env.DB_NAME || 'ai-guessing-game'
    });

    // Initialize services
    const textRepository = new MongoTextRepository();
    const textService = new TextService(textRepository);

    // Check if data already exists
    const existingPairs = await textService.getAllTextPairs();
    if (existingPairs.length > 0) {
      console.log(`Database already contains ${existingPairs.length} text pairs. Skipping seed.`);
      return;
    }

    // Seed the data
    console.log(`Seeding ${seedTextPairs.length} text pairs...`);
    
    for (let i = 0; i < seedTextPairs.length; i++) {
      const pair = seedTextPairs[i];
      try {
        await textService.createTextPair(pair);
        console.log(`✓ Created text pair ${i + 1}/${seedTextPairs.length}: ${pair.category}`);
      } catch (error) {
        console.error(`✗ Failed to create text pair ${i + 1}: ${(error as Error).message}`);
      }
    }

    // Display statistics
    const stats = await textService.getStatistics();
    console.log('\n=== Seeding Complete ===');
    console.log(`Total text entries: ${stats.totalTextEntries}`);
    console.log(`AI entries: ${stats.totalAIEntries}`);
    console.log(`Human entries: ${stats.totalHumanEntries}`);
    console.log(`Text pairs: ${stats.totalTextPairs}`);
    console.log(`Categories: ${stats.categoriesCount}`);

    const categories = await textService.getCategories();
    console.log(`Available categories: ${categories.join(', ')}`);

  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}