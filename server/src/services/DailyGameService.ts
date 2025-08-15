import { IDailyGameSetRepository } from '../repositories/interfaces/IDailyGameSetRepository';
import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import { DailyGameSet, DailyGameData, CreateDailyGameSetDto, UserGameResult, CreateUserGameResultDto } from '../types/text';

export class DailyGameService {
  constructor(
    private dailyGameSetRepository: IDailyGameSetRepository,
    private textRepository: ITextRepository
  ) {}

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
      const gameSet = await this.generateDailyGameSet(today);
      if (gameSet) {
        gameData = await this.dailyGameSetRepository.getLatestDailyGameDataByDate(today);
      }
    }
    
    // If still no game data for today, fall back to latest available
    if (!gameData) {
      gameData = await this.dailyGameSetRepository.getLatestGameData();
    }

    // If sessionId is provided, check for existing user results
    if (gameData && sessionId) {
      const userResult = await this.dailyGameSetRepository.getUserGameResult(sessionId, gameData.gameSet.id);
      if (userResult) {
        gameData.userResult = userResult;
      }
    }

    return gameData;
  }

  // Keep the old method for backward compatibility but make it use latest data
  async getTodayGameData(sessionId?: string): Promise<DailyGameData | null> {
    return this.getLatestGameData(sessionId);
  }

  async generateDailyGameSet(date: Date): Promise<DailyGameSet | null> {
    try {
      // Get 10 random AI texts and 10 random human texts
      const [aiTexts, humanTexts] = await Promise.all([
        this.textRepository.getRandomTextEntries(10, true),
        this.textRepository.getRandomTextEntries(10, false)
      ]);

      if (aiTexts.length < 10 || humanTexts.length < 10) {
        throw new Error('Insufficient text entries to create daily game set');
      }

      // Ensure uniqueness by checking for duplicate IDs
      const aiTextIds = aiTexts.map(text => text.id!);
      const humanTextIds = humanTexts.map(text => text.id!);
      
      // Check for duplicates within AI texts
      const uniqueAiIds = [...new Set(aiTextIds)];
      if (uniqueAiIds.length !== aiTextIds.length) {
        console.warn('Duplicate AI texts detected, regenerating...');
        // Try to get more unique texts
        const moreAiTexts = await this.textRepository.getRandomTextEntries(15, true);
        const filteredAiTexts = moreAiTexts.filter((text, index, arr) =>
          arr.findIndex(t => t.id === text.id) === index
        ).slice(0, 10);
        
        if (filteredAiTexts.length < 10) {
          throw new Error('Insufficient unique AI text entries to create daily game set');
        }
        aiTextIds.splice(0, aiTextIds.length, ...filteredAiTexts.map(text => text.id!));
      }
      
      // Check for duplicates within human texts
      const uniqueHumanIds = [...new Set(humanTextIds)];
      if (uniqueHumanIds.length !== humanTextIds.length) {
        console.warn('Duplicate human texts detected, regenerating...');
        // Try to get more unique texts
        const moreHumanTexts = await this.textRepository.getRandomTextEntries(15, false);
        const filteredHumanTexts = moreHumanTexts.filter((text, index, arr) =>
          arr.findIndex(t => t.id === text.id) === index
        ).slice(0, 10);
        
        if (filteredHumanTexts.length < 10) {
          throw new Error('Insufficient unique human text entries to create daily game set');
        }
        humanTextIds.splice(0, humanTextIds.length, ...filteredHumanTexts.map(text => text.id!));
      }

      const createDto: CreateDailyGameSetDto = {
        date,
        aiTextIds,
        humanTextIds
      };

      return await this.dailyGameSetRepository.createDailyGameSet(createDto);
    } catch (error) {
      console.error('Error generating daily game set:', error);
      return null;
    }
  }

  async saveUserGameResult(data: CreateUserGameResultDto): Promise<UserGameResult | null> {
    try {
      // Check if result already exists
      const existingResult = await this.dailyGameSetRepository.getUserGameResult(
        data.sessionId,
        data.dailyGameSetId
      );

      if (existingResult) {
        // Return existing result instead of creating duplicate
        return existingResult;
      }

      return await this.dailyGameSetRepository.createUserGameResult(data);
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
}