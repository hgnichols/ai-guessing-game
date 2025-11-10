import * as cron from 'node-cron';
import { DailyGameService } from './DailyGameService';
import { GameConfigService } from './GameConfigService';
import { PrismaClient } from '@prisma/client';
import {
  DAILY_RELEASE_CRON_EXPRESSION,
  DAILY_RELEASE_DISPLAY_LABEL,
  DAILY_RELEASE_TIMEZONE,
} from '../config/scheduleConfig';

export class SchedulerService {
  private dailyGameService: DailyGameService;
  private gameConfigService: GameConfigService;
  private isRunning: boolean = false;

  constructor(dailyGameService: DailyGameService, prisma: PrismaClient) {
    this.dailyGameService = dailyGameService;
    this.gameConfigService = GameConfigService.getInstance(prisma);
  }

  start(): void {
    if (this.isRunning) {
      console.log('Scheduler is already running');
      return;
    }

    // Schedule daily content generation at 12:00 AM Eastern Time every day
    cron.schedule(
      DAILY_RELEASE_CRON_EXPRESSION,
      async () => {
        console.log('Starting daily content generation job...');
        await this.generateDailyContent();
      },
      {
        timezone: DAILY_RELEASE_TIMEZONE,
      }
    );

    this.isRunning = true;
    console.log('Scheduler started successfully');
    console.log(
      `Daily content generation: ${DAILY_RELEASE_DISPLAY_LABEL} (${DAILY_RELEASE_TIMEZONE})`
    );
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
      
      // Get configuration from database
      const config = await this.gameConfigService.getConfig();
      console.log(`📋 Using config from database: ${config.contentPairCount} content pairs, target score: ${config.challengeTargetScore}`);
      
      // Create new game set for tomorrow using configuration from database
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      
      console.log(`📅 Generating game set for: ${tomorrow.toDateString()}`);
      
      const gameSet = await this.dailyGameService.generateDailyGameSet(
        tomorrow,
        config.contentPairCount,
        config.challengeTargetScore
      );
      
      if (gameSet) {
        console.log(`✅ Created new game set for ${gameSet.date.toISOString()}`);
        console.log(`🎮 Game set ID: ${gameSet.id}`);
        console.log(`📝 Total entries: ${gameSet.textEntries?.length || 0}`);
        console.log(`🎯 Target score: ${gameSet.challengeTargetScore}`);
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
        `Daily content: ${DAILY_RELEASE_DISPLAY_LABEL}`
      ] : []
    };
  }
}
