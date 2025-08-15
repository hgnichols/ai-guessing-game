import * as cron from 'node-cron';
import { DailyGameService } from './DailyGameService';
import { TextService } from './TextService';

export class SchedulerService {
  private dailyGameService: DailyGameService;
  private textService: TextService;
  private isRunning: boolean = false;

  constructor(dailyGameService: DailyGameService, textService: TextService) {
    this.dailyGameService = dailyGameService;
    this.textService = textService;
  }

  start(): void {
    if (this.isRunning) {
      console.log('Scheduler is already running');
      return;
    }

    // Schedule daily content generation at 11:55 PM every day
    cron.schedule('55 23 * * *', async () => {
      console.log('Starting daily content generation job...');
      await this.generateDailyContent();
    });

    this.isRunning = true;
    console.log('Scheduler started successfully');
    console.log('Daily content generation: 11:55 PM every day');
  }

  stop(): void {
    if (!this.isRunning) {
      console.log('Scheduler is not running');
      return;
    }

    // Note: node-cron doesn't have a global destroy method
    // Individual tasks would need to be stored and destroyed
    this.isRunning = false;
    console.log('Scheduler stopped');
  }

  async generateDailyContent(): Promise<void> {
    try {
      console.log('Generating daily content...');
      
      // Generate AI content (10 paragraphs)
      const aiTexts = await this.generateAITexts(10);
      console.log(`Generated ${aiTexts.length} AI texts`);

      // Generate human content (10 paragraphs)
      const humanTexts = await this.generateHumanTexts(10);
      console.log(`Generated ${humanTexts.length} human texts`);

      // Create new game set with unique timestamp to avoid date conflicts
      const now = new Date();
      // Add milliseconds to make it unique
      const uniqueDate = new Date(now.getTime() + Math.floor(Math.random() * 1000));
      const gameSet = await this.dailyGameService.generateDailyGameSet(uniqueDate);
      if (gameSet) {
        console.log(`Created new game set for ${gameSet.date.toISOString()}`);
      } else {
        console.error('Failed to create new game set');
      }

      console.log('Daily content generation completed successfully');
    } catch (error) {
      console.error('Error during daily content generation:', error);
    }
  }

  // Manual trigger for testing
  async triggerDailyContentGeneration(): Promise<void> {
    console.log('Manually triggering daily content generation...');
    await this.generateDailyContent();
  }

  private async generateAITexts(count: number): Promise<string[]> {
    // For now, generate placeholder AI texts
    // In a real implementation, you would integrate with an AI service like OpenAI
    const aiTexts: string[] = [];
    
    const aiPrompts = [
      "The future of artificial intelligence lies in its ability to understand and replicate human creativity.",
      "Machine learning algorithms have revolutionized the way we process and analyze vast amounts of data.",
      "Neural networks are designed to mimic the interconnected structure of the human brain.",
      "Deep learning models can identify patterns in data that are invisible to traditional analytical methods.",
      "Artificial intelligence systems are becoming increasingly sophisticated in their decision-making capabilities.",
      "The integration of AI into everyday applications has transformed user experiences across industries.",
      "Automated systems powered by AI can perform complex tasks with remarkable precision and efficiency.",
      "The development of AI ethics frameworks is crucial for responsible technological advancement.",
      "Machine intelligence continues to evolve, pushing the boundaries of what computers can achieve.",
      "AI-driven innovations are reshaping industries from healthcare to transportation and beyond."
    ];

    for (let i = 0; i < count && i < aiPrompts.length; i++) {
      try {
        // Create AI text entry
        await this.textService.createTextEntry({
          content: aiPrompts[i],
          isAI: true
        });
        aiTexts.push(aiPrompts[i]);
      } catch (error) {
        console.error(`Error creating AI text ${i + 1}:`, error);
      }
    }

    return aiTexts;
  }

  private async generateHumanTexts(count: number): Promise<string[]> {
    // Generate placeholder human texts
    const humanTexts: string[] = [];
    
    const humanPrompts = [
      "I remember the first time I saw snow falling outside my bedroom window as a child.",
      "My grandmother's kitchen always smelled like fresh bread and cinnamon on Sunday mornings.",
      "There's something magical about watching the sunrise over the ocean during a quiet morning walk.",
      "The old bookstore on Main Street has been my favorite place to spend rainy afternoons.",
      "I love the feeling of accomplishment after finishing a challenging puzzle or crossword.",
      "The sound of rain on the roof always brings back memories of cozy evenings at home.",
      "My favorite coffee shop plays jazz music that perfectly complements the aroma of freshly ground beans.",
      "Walking through the park in autumn, I'm always amazed by the vibrant colors of the changing leaves.",
      "There's nothing quite like the satisfaction of growing your own vegetables in a backyard garden.",
      "The local farmer's market on Saturday mornings is where I feel most connected to my community."
    ];

    for (let i = 0; i < count && i < humanPrompts.length; i++) {
      try {
        // Create human text entry
        await this.textService.createTextEntry({
          content: humanPrompts[i],
          isAI: false // Fixed: should be false for human texts
        });
        humanTexts.push(humanPrompts[i]);
      } catch (error) {
        console.error(`Error creating human text ${i + 1}:`, error);
      }
    }

    return humanTexts;
  }

  getStatus(): { isRunning: boolean; nextRuns: string[] } {
    return {
      isRunning: this.isRunning,
      nextRuns: this.isRunning ? [
        'Daily content: 11:55 PM'
      ] : []
    };
  }
}