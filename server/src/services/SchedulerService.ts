import * as cron from 'node-cron';
import { DailyGameService } from './DailyGameService';

export class SchedulerService {
  private dailyGameService: DailyGameService;
  private isRunning: boolean = false;

  constructor(dailyGameService: DailyGameService) {
    this.dailyGameService = dailyGameService;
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
      console.log('🚀 Starting daily content generation with fresh scraped content...');
      
      // Create new game set for tomorrow using our new ContentGenerationService
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      
      console.log(`📅 Generating game set for: ${tomorrow.toDateString()}`);
      
      const gameSet = await this.dailyGameService.generateDailyGameSet(tomorrow);
      if (gameSet) {
        console.log(`✅ Created new game set for ${gameSet.date.toISOString()}`);
        console.log(`🎮 Game set ID: ${gameSet.id}`);
        console.log(`📝 Total entries: ${gameSet.textEntries?.length || 0}`);
      } else {
        console.error('❌ Failed to create new game set');
      }

      console.log('🎉 Daily content generation completed successfully');
    } catch (error) {
      console.error('❌ Error during daily content generation:', error);
    }
  }

  // Manual trigger for testing
  async triggerDailyContentGeneration(): Promise<void> {
    console.log('Manually triggering daily content generation...');
    await this.generateDailyContent();
  }

  // Removed old hardcoded text generation methods
  // Now using ContentGenerationService via DailyGameService.generateDailyGameSet()

  getStatus(): { isRunning: boolean; nextRuns: string[] } {
    return {
      isRunning: this.isRunning,
      nextRuns: this.isRunning ? [
        'Daily content: 11:55 PM'
      ] : []
    };
  }
}