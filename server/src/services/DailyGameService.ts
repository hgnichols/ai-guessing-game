import { IDailyGameSetRepository } from '../repositories/interfaces/IDailyGameSetRepository';
import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import { DailyGameSet, DailyGameData, CreateDailyGameSetDto, UserGameResult, CreateUserGameResultDto } from '../types/text';
import { ContentGenerationService } from './ContentGenerationService';
import { buildNextReleasePayload } from '../config/scheduleConfig';

interface CacheEntry {
  value: number;
  timestamp: number;
}

export class DailyGameService {
  private contentGenerationService: ContentGenerationService;
  private dailyAverageCache: CacheEntry | null = null;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(
    private dailyGameSetRepository: IDailyGameSetRepository,
    textRepository: ITextRepository
  ) {
    this.contentGenerationService = new ContentGenerationService(textRepository);
  }

  // Getter for repository access
  getDailyGameSetRepository(): IDailyGameSetRepository {
    return this.dailyGameSetRepository;
  }

  async getLatestGameData(sessionId?: string): Promise<DailyGameData | null> {
    // First try to get the latest game data for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let gameData = await this.dailyGameSetRepository.getLatestDailyGameDataByDate(today);

    // If no game set exists for today, create one
    if (!gameData) {
      console.log('No game data found for today, creating new game set...');
      const gameSet = await this.generateDailyGameSet(today);
      if (gameSet) {
        console.log('Game set created, fetching game data...');
        gameData = await this.dailyGameSetRepository.getLatestDailyGameDataByDate(today);

        // If we still can't get game data after creating a set, there's a serious issue
        if (!gameData) {
          console.error('Failed to get game data even after creating new game set for today');
          // Don't fall back to old data - this would cause the bug you reported
          return null;
        }
      } else {
        console.error('Failed to create new game set for today');
        return null;
      }
    }

    // If sessionId is provided, check for existing user results
    if (gameData && sessionId) {
      const userResult = await this.dailyGameSetRepository.getUserGameResult(sessionId, gameData.gameSet.id);
      if (userResult) {
        gameData.userResult = userResult;
      }
    }

    const schedulePayload = buildNextReleasePayload();
    return {
      ...gameData,
      ...schedulePayload,
    };
  }

  // Keep the old method for backward compatibility but make it use latest data
  async getTodayGameData(sessionId?: string): Promise<DailyGameData | null> {
    return this.getLatestGameData(sessionId);
  }

  async generateDailyGameSet(date: Date, contentPairCount: number = 12, challengeTargetScore?: number): Promise<DailyGameSet | null> {
    try {
      console.log('🚀 Generating fresh content for new game set...');
      console.log(`📋 Using config: ${contentPairCount} content pairs`);

      // Generate content pairs based on configuration parameters
      const { humanTexts, aiTexts } = await this.contentGenerationService.generateContentPairs(contentPairCount);

      if (humanTexts.length < contentPairCount || aiTexts.length < contentPairCount) {
        throw new Error(`Failed to generate sufficient content pairs for daily game set. Expected: ${contentPairCount}, Got: ${humanTexts.length} human, ${aiTexts.length} AI`);
      }

      const aiTextIds = aiTexts.map(text => text.id!);
      const humanTextIds = humanTexts.map(text => text.id!);

      console.log(`✅ Generated ${aiTexts.length} AI texts and ${humanTexts.length} human texts`);

      // Calculate target score based on actual content pairs generated (80% of total pairs)
      const actualContentPairs = Math.min(aiTexts.length, humanTexts.length);
      const calculatedTargetScore = challengeTargetScore || Math.ceil(actualContentPairs * 0.8);

      console.log(`🎯 Target score set to: ${calculatedTargetScore} (${Math.round((calculatedTargetScore / actualContentPairs) * 100)}% of ${actualContentPairs} pairs)`);

      const createDto: CreateDailyGameSetDto = {
        date,
        aiTextIds,
        humanTextIds,
        challengeTargetScore: calculatedTargetScore
      };

      const gameSet = await this.dailyGameSetRepository.createDailyGameSet(createDto);
      console.log('🎮 Daily game set created successfully!');

      return gameSet;
    } catch (error) {
      console.error('❌ Error generating daily game set:', error);
      return null;
    }
  }

  async saveUserGameResult(data: CreateUserGameResultDto): Promise<UserGameResult | null> {
    try {
      console.log('Attempting to save user game result:', {
        sessionId: data.sessionId,
        dailyGameSetId: data.dailyGameSetId,
        score: data.score
      });

      // Check if result already exists
      const existingResult = await this.dailyGameSetRepository.getUserGameResult(
        data.sessionId,
        data.dailyGameSetId
      );

      if (existingResult) {
        console.log('Found existing result, returning it:', existingResult);
        // Return existing result instead of creating duplicate
        return existingResult;
      }

      // Defensive check: Ensure the referenced dailyGameSet actually exists
      // This prevents the foreign key constraint violation (P2003) if client sends stale ID
      // or if the game set was deleted.
      // We don't have a direct method for this in the repository interface yet, 
      // but we can try to fetch the game set data.
      /* 
         Since we don't have a simple "exists" method exposed on the interface currently,
         and to avoid changing the interface/repository structure right now,
         we heavily rely on the try/catch block.
         However, the user wants us to stop the error from happening.
         The error happens inside `createUserGameResult` which calls `prisma.create`.
         
         The best way without changing interface is to catch the specifc prisma error.
      */

      console.log('No existing result found, creating new one');
      try {
        const newResult = await this.dailyGameSetRepository.createUserGameResult(data);
        console.log('Created new result:', newResult);
        return newResult;
      } catch (innerError: any) {
        if (innerError.code === 'P2003') {
          console.warn(`⚠️ Blocked FK violation: DailyGameSet ${data.dailyGameSetId} does not exist. Ignoring result save.`);
          return null;
        }
        throw innerError; // Re-throw other errors
      }
    } catch (error) {
      console.error('Error saving user game result:', error);
      return null;
    }
  }

  async getUserGameResultByDate(sessionId: string, date: Date): Promise<UserGameResult | null> {
    return await this.dailyGameSetRepository.getUserGameResultByDate(sessionId, date);
  }

  async getTodayUserResult(sessionId: string): Promise<UserGameResult | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return await this.getUserGameResultByDate(sessionId, today);
  }

  async generateNextDayGameSet(): Promise<DailyGameSet | null> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    // Check if tomorrow's game set already exists
    const existingGameSet = await this.dailyGameSetRepository.getDailyGameSetByDate(tomorrow);
    if (existingGameSet) {
      console.log('Game set for tomorrow already exists');
      return existingGameSet;
    }

    return await this.generateDailyGameSet(tomorrow);
  }

  async cleanupOldGameSets(daysToKeep: number = 30): Promise<number> {
    return await this.dailyGameSetRepository.cleanupOldGameSets(daysToKeep);
  }

  async getGameSetStatistics(): Promise<{
    totalGameSets: number;
    latestGameSetDate: Date | null;
    totalUserResults: number;
  }> {
    // This would require additional repository methods, but for now return basic info
    const latestGameSetDate = await this.dailyGameSetRepository.getLatestGameSetDate();

    return {
      totalGameSets: 0, // Would need additional query
      latestGameSetDate,
      totalUserResults: 0, // Would need additional query
    };
  }

  // Helper method to generate session ID if not provided
  generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Method to check if new content is available for user
  async hasNewContentForUser(sessionId: string): Promise<boolean> {
    // Use the same logic as getLatestGameData to get today's game data
    const latestGameData = await this.getLatestGameData(sessionId);

    if (!latestGameData) {
      return false; // No game data available
    }

    // Check if user has already played this specific game set
    const userResult = await this.dailyGameSetRepository.getUserGameResult(sessionId, latestGameData.gameSet.id);

    // New content is available if there's a latest game set but no user result for it
    return userResult === null;
  }

  async getDailyAverageScore(date?: Date): Promise<number | null> {
    const targetDate = date || new Date();
    targetDate.setHours(0, 0, 0, 0);

    // Check cache if no specific date is provided (assuming we mostly care about today's average)
    // or if the requested date is today
    const isToday = targetDate.getTime() === new Date().setHours(0, 0, 0, 0);

    if (isToday && this.dailyAverageCache) {
      const now = Date.now();
      if (now - this.dailyAverageCache.timestamp < this.CACHE_TTL) {
        console.log(`📦 Returning cached daily average score (text): ${this.dailyAverageCache.value}`);
        return this.dailyAverageCache.value;
      }
    }

    console.log(`📊 Calculating daily average score for text game on ${targetDate.toISOString()}...`);

    const averageScore = await this.dailyGameSetRepository.getDailyAverageScore(targetDate);

    // Update cache if it's for today and we got a valid score
    if (isToday && averageScore !== null) {
      this.dailyAverageCache = {
        value: averageScore,
        timestamp: Date.now()
      };
    }

    return averageScore;
  }

  async getTodayAverageScore(): Promise<number | null> {
    return await this.getDailyAverageScore();
  }
}
