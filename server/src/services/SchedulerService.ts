import * as cron from 'node-cron';

import { GameConfigService } from './GameConfigService';
import { PrismaClient } from '@prisma/client';
import {
  DAILY_RELEASE_CRON_EXPRESSION,
  DAILY_RELEASE_DISPLAY_LABEL,
  DAILY_RELEASE_TIMEZONE,
} from '../config/scheduleConfig';
import { exec } from 'child_process';
import * as path from 'path';

export class SchedulerService {
  private gameConfigService: GameConfigService;
  private isRunning: boolean = false;

  constructor(
    prisma: PrismaClient
  ) {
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

    this.isRunning = false;
    console.log('Scheduler stopped');
  }

  async generateDailyContent(): Promise<void> {
    try {
      console.log('🚀 Starting daily content generation via script...');

      // Get configuration from database
      const config = await this.gameConfigService.getConfig();
      console.log(`📋 Using config from database: ${config.contentPairCount} content pairs, target score: ${config.challengeTargetScore}`);

      // Execute the script as a child process
      const scriptPath = path.resolve(process.cwd(), 'create-new-game-set.js');
      const command = `node "${scriptPath}" --content-pairs ${config.contentPairCount} --target-score ${config.challengeTargetScore}`;

      console.log(`Executing command: ${command}`);

      // Using exec to run the node command
      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error(`❌ Error executing script: ${error.message}`);
          return;
        }
        if (stderr) {
          console.error(`Script stderr: ${stderr}`);
        }
        console.log(`Script stdout: \n${stdout}`);
        console.log('🎉 Daily content generation script completed');
      });

    } catch (error) {
      console.error('❌ Error triggering daily content generation script:', error);
    }
  }

  // Manual trigger for testing
  async triggerDailyContentGeneration(): Promise<void> {
    console.log('Manually triggering daily content generation...');
    await this.generateDailyContent();
  }

  getStatus(): { isRunning: boolean; nextRuns: string[] } {
    return {
      isRunning: this.isRunning,
      nextRuns: this.isRunning ? [
        `Daily content: ${DAILY_RELEASE_DISPLAY_LABEL}`
      ] : []
    };
  }
}
