import { IDailyGameSetRepository } from './interfaces/IDailyGameSetRepository';
import { DailyGameSet, DailyGameData, CreateDailyGameSetDto, UserGameResult, CreateUserGameResultDto, TextEntry } from '../types/text';
import { PrismaClient } from '@prisma/client';

export class PrismaDailyGameSetRepository implements IDailyGameSetRepository {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async createDailyGameSet(data: CreateDailyGameSetDto): Promise<DailyGameSet> {
    // Instead of shuffling all texts together, create proper pairs
    // Shuffle AI texts and human texts separately to maintain pairing integrity
    const shuffledAiIds = this.shuffleArray([...data.aiTextIds]);
    const shuffledHumanIds = this.shuffleArray([...data.humanTextIds]);
    
    // Use the actual number of content pairs instead of hardcoded 12
    const contentPairCount = Math.min(data.aiTextIds.length, data.humanTextIds.length);
    
    // Create entries with proper pairing: each pair gets consecutive indices
    // AI text at even indices (0, 2, 4, ...), Human text at odd indices (1, 3, 5, ...)
    const entries = [];
    for (let i = 0; i < contentPairCount; i++) {
      entries.push({
        textEntryId: shuffledAiIds[i],
        orderIndex: i * 2, // 0, 2, 4, 6, 8, 10, ...
      });
      entries.push({
        textEntryId: shuffledHumanIds[i],
        orderIndex: i * 2 + 1, // 1, 3, 5, 7, 9, 11, ...
      });
    }
    
    const gameSet = await this.prisma.dailyGameSet.create({
      data: {
        date: data.date,
        challengeTargetScore: data.challengeTargetScore || 8,
        challengeMaxAttempts: data.challengeMaxAttempts || 12,
        textEntries: {
          create: entries,
        },
      },
      include: {
        textEntries: {
          include: {
            textEntry: true,
          },
          orderBy: {
            orderIndex: 'asc',
          },
        },
      },
    });

    return this.mapDailyGameSetToDto(gameSet);
  }

  async getDailyGameSetByDate(date: Date): Promise<DailyGameSet | null> {
    const gameSet = await this.prisma.dailyGameSet.findFirst({
      where: { date },
      include: {
        textEntries: {
          include: {
            textEntry: true,
          },
          orderBy: {
            orderIndex: 'asc',
          },
        },
      },
    });

    return gameSet ? this.mapDailyGameSetToDto(gameSet) : null;
  }

  async getLatestDailyGameSetByDate(date: Date): Promise<DailyGameSet | null> {
    const gameSet = await this.prisma.dailyGameSet.findFirst({
      where: {
        date: {
          gte: date,
          lt: new Date(date.getTime() + 24 * 60 * 60 * 1000) // Next day
        }
      },
      orderBy: { createdAt: 'desc' }, // Get the latest one for this date
      include: {
        textEntries: {
          include: {
            textEntry: true,
          },
          orderBy: {
            orderIndex: 'asc',
          },
        },
      },
    });

    return gameSet ? this.mapDailyGameSetToDto(gameSet) : null;
  }

  async getTodayGameSet(): Promise<DailyGameSet | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.getDailyGameSetByDate(today);
  }

  async getDailyGameData(date: Date): Promise<DailyGameData | null> {
    const gameSet = await this.getDailyGameSetByDate(date);
    if (!gameSet || !gameSet.textEntries) {
      return null;
    }

    // Group texts into pairs (AI + Human)
    const aiTexts = gameSet.textEntries
      .filter(entry => entry.textEntry?.isAI);
    
    const humanTexts = gameSet.textEntries
      .filter(entry => !entry.textEntry?.isAI);

    const expectedPairs = Math.min(aiTexts.length, humanTexts.length);
    if (expectedPairs === 0) {
      return null;
    }

    const textPairs = aiTexts.map((aiEntry, index) => ({
      aiText: this.mapTextEntryToDto(aiEntry.textEntry!),
      humanText: this.mapTextEntryToDto(humanTexts[index].textEntry!),
      round: index + 1,
    }));

    return {
      gameSet,
      textPairs,
    };
  }

  async getLatestDailyGameDataByDate(date: Date): Promise<DailyGameData | null> {
    const gameSet = await this.getLatestDailyGameSetByDate(date);
    if (!gameSet || !gameSet.textEntries) {
      return null;
    }

    // Get all text entries with their relationships
    const allTextIds = gameSet.textEntries.map(entry => entry.textEntryId);
    const textsWithRelations = await this.prisma.textEntry.findMany({
      where: {
        id: { in: allTextIds }
      },
      include: {
        basedOnText: true, // For AI texts, get the human text they're based on
        aiVersions: true   // For human texts, get the AI versions
      }
    });

    // Create a map for quick lookup
    const textMap = new Map(textsWithRelations.map(text => [text.id, text]));

    // Find AI texts that have a basedOnTextId and their corresponding human text is in the game set
    const textPairs = [];
    const usedTexts = new Set<string>();

    for (const text of textsWithRelations) {
      if (text.isAI && text.basedOnTextId && textMap.has(text.basedOnTextId)) {
        const humanText = textMap.get(text.basedOnTextId)!;
        
        // Make sure both texts are in the game set and not already used
        if (!usedTexts.has(text.id) && !usedTexts.has(humanText.id)) {
          usedTexts.add(text.id);
          usedTexts.add(humanText.id);
          
          textPairs.push({
            aiText: this.mapTextEntryToDto(text),
            humanText: this.mapTextEntryToDto(humanText),
            round: textPairs.length + 1,
          });
        }
      }
    }

    // Ensure we have the expected number of pairs
    const expectedPairs = Math.min(
      textsWithRelations.filter(t => t.isAI).length,
      textsWithRelations.filter(t => !t.isAI).length
    );
    
    if (textPairs.length !== expectedPairs) {
      console.error(`Could not create ${expectedPairs} proper text pairs from game set!`, {
        expectedPairs,
        actualPairs: textPairs.length,
        totalTexts: textsWithRelations.length
      });
      return null;
    }

    return {
      gameSet,
      textPairs,
    };
  }

  async createUserGameResult(data: CreateUserGameResultDto): Promise<UserGameResult> {
    const result = await this.prisma.userGameResult.create({
      data: {
        sessionId: data.sessionId,
        dailyGameSetId: data.dailyGameSetId,
        score: data.score,
        totalRounds: data.totalRounds,
        accuracy: data.accuracy,
        selections: JSON.stringify(data.selections),
      },
    });

    return this.mapUserGameResultToDto(result);
  }

  async getUserGameResult(sessionId: string, dailyGameSetId: string): Promise<UserGameResult | null> {
    const result = await this.prisma.userGameResult.findUnique({
      where: {
        sessionId_dailyGameSetId: {
          sessionId,
          dailyGameSetId,
        },
      },
    });

    return result ? this.mapUserGameResultToDto(result) : null;
  }

  async getUserGameResultByDate(sessionId: string, date: Date): Promise<UserGameResult | null> {
    const gameSet = await this.getDailyGameSetByDate(date);
    if (!gameSet) {
      return null;
    }

    return this.getUserGameResult(sessionId, gameSet.id);
  }

  async getLatestGameSetDate(): Promise<Date | null> {
    const latestGameSet = await this.prisma.dailyGameSet.findFirst({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        date: true,
      },
    });

    return latestGameSet?.date || null;
  }

  async getLatestGameSet(): Promise<DailyGameSet | null> {
    const gameSet = await this.prisma.dailyGameSet.findFirst({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        textEntries: {
          include: {
            textEntry: true,
          },
          orderBy: {
            orderIndex: 'asc',
          },
        },
      },
    });

    return gameSet ? this.mapDailyGameSetToDto(gameSet) : null;
  }

  async getLatestGameData(): Promise<DailyGameData | null> {
    const gameSet = await this.getLatestGameSet();
    if (!gameSet || !gameSet.textEntries) {
      return null;
    }

    // Get all text entries with their relationships
    const allTextIds = gameSet.textEntries.map(entry => entry.textEntryId);
    const textsWithRelations = await this.prisma.textEntry.findMany({
      where: {
        id: { in: allTextIds }
      },
      include: {
        basedOnText: true, // For AI texts, get the human text they're based on
        aiVersions: true   // For human texts, get the AI versions
      }
    });

    // Create a map for quick lookup
    const textMap = new Map(textsWithRelations.map(text => [text.id, text]));

    // Find AI texts that have a basedOnTextId and their corresponding human text is in the game set
    const textPairs = [];
    const usedTexts = new Set<string>();

    for (const text of textsWithRelations) {
      if (text.isAI && text.basedOnTextId && textMap.has(text.basedOnTextId)) {
        const humanText = textMap.get(text.basedOnTextId)!;
        
        // Make sure both texts are in the game set and not already used
        if (!usedTexts.has(text.id) && !usedTexts.has(humanText.id)) {
          usedTexts.add(text.id);
          usedTexts.add(humanText.id);
          
          textPairs.push({
            aiText: this.mapTextEntryToDto(text),
            humanText: this.mapTextEntryToDto(humanText),
            round: textPairs.length + 1,
          });
        }
      }
    }

    // Ensure we have the expected number of pairs
    const expectedPairs = Math.min(
      textsWithRelations.filter(t => t.isAI).length,
      textsWithRelations.filter(t => !t.isAI).length
    );
    
    if (textPairs.length !== expectedPairs) {
      console.error(`Could not create ${expectedPairs} proper text pairs from game set!`, {
        expectedPairs,
        actualPairs: textPairs.length,
        totalTexts: textsWithRelations.length
      });
      return null;
    }

    return {
      gameSet,
      textPairs,
    };
  }

  async cleanupOldGameSets(daysToKeep: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await this.prisma.dailyGameSet.deleteMany({
      where: {
        date: {
          lt: cutoffDate,
        },
      },
    });

    return result.count;
  }

  async getDailyAverageScore(date: Date): Promise<number | null> {
    // Get the latest game set for the specified date
    const gameSet = await this.getLatestDailyGameSetByDate(date);
    if (!gameSet) {
      console.log('No game set found for date:', date);
      return null;
    }

    console.log('Found game set:', gameSet.id);

    // Get all user results for this game set
    const userResults = await this.prisma.userGameResult.findMany({
      where: {
        dailyGameSetId: gameSet.id,
      },
      select: {
        score: true,
        sessionId: true,
      },
    });

    console.log('Found user results:', userResults.length);
    console.log('Scores:', userResults.map(r => ({ score: r.score, sessionId: r.sessionId })));

    if (userResults.length === 0) {
      return 0;
    }

    // Calculate the average score
    const totalScore = userResults.reduce((sum, result) => sum + result.score, 0);
    const averageScore = totalScore / userResults.length;

    console.log('Total score:', totalScore, 'Count:', userResults.length, 'Average:', averageScore);

    return Math.round(averageScore * 100) / 100; // Round to 2 decimal places
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private mapDailyGameSetToDto(gameSet: any): DailyGameSet {
    return {
      id: gameSet.id,
      date: gameSet.date,
      createdAt: gameSet.createdAt,
      updatedAt: gameSet.updatedAt,
      challengeTargetScore: gameSet.challengeTargetScore || 8,
      challengeMaxAttempts: gameSet.challengeMaxAttempts || 12,
      textEntries: gameSet.textEntries?.map((entry: any) => ({
        id: entry.id,
        dailyGameSetId: entry.dailyGameSetId,
        textEntryId: entry.textEntryId,
        orderIndex: entry.orderIndex,
        textEntry: entry.textEntry ? this.mapTextEntryToDto(entry.textEntry) : undefined,
      })),
      userResults: gameSet.userResults?.map((result: any) => this.mapUserGameResultToDto(result)),
    };
  }

  private mapTextEntryToDto(entry: any): TextEntry {
    return {
      id: entry.id,
      content: entry.content,
      isAI: entry.isAI,
      basedOnTextId: entry.basedOnTextId,
      basedOnText: entry.basedOnText ? this.mapTextEntryToDto(entry.basedOnText) : null,
      aiVersions: entry.aiVersions ? entry.aiVersions.map((ai: any) => this.mapTextEntryToDto(ai)) : undefined,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  }

  private mapUserGameResultToDto(result: any): UserGameResult {
    return {
      id: result.id,
      sessionId: result.sessionId,
      dailyGameSetId: result.dailyGameSetId,
      score: result.score,
      totalRounds: result.totalRounds,
      accuracy: result.accuracy,
      selections: result.selections,
      completedAt: result.completedAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }
}