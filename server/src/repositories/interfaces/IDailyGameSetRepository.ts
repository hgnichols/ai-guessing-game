import { DailyGameSet, DailyGameData, CreateDailyGameSetDto, UserGameResult, CreateUserGameResultDto } from '../../types/text';

export interface IDailyGameSetRepository {
  // Daily Game Set operations
  createDailyGameSet(data: CreateDailyGameSetDto): Promise<DailyGameSet>;
  getDailyGameSetByDate(date: Date): Promise<DailyGameSet | null>;
  getLatestDailyGameSetByDate(date: Date): Promise<DailyGameSet | null>;
  getTodayGameSet(): Promise<DailyGameSet | null>;
  getDailyGameData(date: Date): Promise<DailyGameData | null>;
  getLatestDailyGameDataByDate(date: Date): Promise<DailyGameData | null>;
  getLatestGameSet(): Promise<DailyGameSet | null>;
  getLatestGameData(): Promise<DailyGameData | null>;
  
  // User Game Result operations
  createUserGameResult(data: CreateUserGameResultDto): Promise<UserGameResult>;
  getUserGameResult(sessionId: string, dailyGameSetId: string): Promise<UserGameResult | null>;
  getUserGameResultByDate(sessionId: string, date: Date): Promise<UserGameResult | null>;
  
  // Utility operations
  getLatestGameSetDate(): Promise<Date | null>;
  cleanupOldGameSets(daysToKeep: number): Promise<number>;
  getDailyAverageScore(date: Date): Promise<number | null>;
}