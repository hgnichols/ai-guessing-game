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
    
    // Create entries with proper pairing: each pair gets consecutive indices
    // AI text at even indices (0, 2, 4, ...), Human text at odd indices (1, 3, 5, ...)
    const entries = [];
    for (let i = 0; i < 10; i++) {
      entries.push({
        textEntryId: shuffledAiIds[i],
        orderIndex: i * 2, // 0, 2, 4, 6, 8, 10, 12, 14, 16, 18
      });
      entries.push({
        textEntryId: shuffledHumanIds[i],
        orderIndex: i * 2 + 1, // 1, 3, 5, 7, 9, 11, 13, 15, 17, 19
      });
    }
    
    const gameSet = await this.prisma.dailyGameSet.create({
      data: {
        date: data.date,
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
      .filter(entry => entry.textEntry?.isAI)
      .slice(0, 10);
    
    const humanTexts = gameSet.textEntries
      .filter(entry => !entry.textEntry?.isAI)
      .slice(0, 10);

    if (aiTexts.length < 10 || humanTexts.length < 10) {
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

    // Use the same logic as getLatestGameData to ensure consistency
    // Sort all texts by their order index
    const allTexts = gameSet.textEntries
      .sort((a, b) => a.orderIndex - b.orderIndex);

    // Ensure we have exactly 20 texts (10 AI + 10 Human)
    if (allTexts.length !== 20) {
      return null;
    }

    // With the pairing structure:
    // AI texts are at even indices (0, 2, 4, 6, 8, 10, 12, 14, 16, 18)
    // Human texts are at odd indices (1, 3, 5, 7, 9, 11, 13, 15, 17, 19)
    const textPairs = [];
    const usedTexts = new Set<string>();
    
    // Create pairs from the ordered structure
    for (let i = 0; i < 10; i++) {
      const aiEntry = allTexts[i * 2];     // Even index: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18
      const humanEntry = allTexts[i * 2 + 1]; // Odd index: 1, 3, 5, 7, 9, 11, 13, 15, 17, 19
      
      // Verify we have the correct types
      if (!aiEntry.textEntry?.isAI) {
        console.error('Expected AI text at even index but found human text!', {
          index: i * 2,
          textId: aiEntry.textEntry?.id,
          isAI: aiEntry.textEntry?.isAI
        });
        return null;
      }
      
      if (humanEntry.textEntry?.isAI) {
        console.error('Expected human text at odd index but found AI text!', {
          index: i * 2 + 1,
          textId: humanEntry.textEntry?.id,
          isAI: humanEntry.textEntry?.isAI
        });
        return null;
      }
      
      // Check for duplicates (should never happen with proper structure)
      if (!aiEntry.textEntry?.id || !humanEntry.textEntry?.id) {
        console.error('Missing text entry data!', {
          aiEntry: aiEntry.textEntry,
          humanEntry: humanEntry.textEntry,
          round: i + 1
        });
        return null;
      }
      
      if (usedTexts.has(aiEntry.textEntry.id) || usedTexts.has(humanEntry.textEntry.id)) {
        console.error('Duplicate text detected in game set!', {
          aiId: aiEntry.textEntry.id,
          humanId: humanEntry.textEntry.id,
          round: i + 1
        });
        return null;
      }
      
      usedTexts.add(aiEntry.textEntry.id);
      usedTexts.add(humanEntry.textEntry.id);
      
      textPairs.push({
        aiText: this.mapTextEntryToDto(aiEntry.textEntry),
        humanText: this.mapTextEntryToDto(humanEntry.textEntry),
        round: i + 1,
      });
    }

    // Final verification: ensure all 20 texts are unique
    if (usedTexts.size !== 20) {
      console.error('Not all texts are unique in game set!', {
        expectedCount: 20,
        actualCount: usedTexts.size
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

    // Sort all texts by their order index
    const allTexts = gameSet.textEntries
      .sort((a, b) => a.orderIndex - b.orderIndex);

    // Ensure we have exactly 20 texts (10 AI + 10 Human)
    if (allTexts.length !== 20) {
      return null;
    }

    // With the new pairing structure:
    // AI texts are at even indices (0, 2, 4, 6, 8, 10, 12, 14, 16, 18)
    // Human texts are at odd indices (1, 3, 5, 7, 9, 11, 13, 15, 17, 19)
    const textPairs = [];
    const usedTexts = new Set<string>();
    
    // Create pairs from the ordered structure
    for (let i = 0; i < 10; i++) {
      const aiEntry = allTexts[i * 2];     // Even index: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18
      const humanEntry = allTexts[i * 2 + 1]; // Odd index: 1, 3, 5, 7, 9, 11, 13, 15, 17, 19
      
      // Verify we have the correct types
      if (!aiEntry.textEntry?.isAI) {
        console.error('Expected AI text at even index but found human text!', {
          index: i * 2,
          textId: aiEntry.textEntry?.id,
          isAI: aiEntry.textEntry?.isAI
        });
        return null;
      }
      
      if (humanEntry.textEntry?.isAI) {
        console.error('Expected human text at odd index but found AI text!', {
          index: i * 2 + 1,
          textId: humanEntry.textEntry?.id,
          isAI: humanEntry.textEntry?.isAI
        });
        return null;
      }
      
      // Check for duplicates (should never happen with proper structure)
      if (!aiEntry.textEntry?.id || !humanEntry.textEntry?.id) {
        console.error('Missing text entry data!', {
          aiEntry: aiEntry.textEntry,
          humanEntry: humanEntry.textEntry,
          round: i + 1
        });
        return null;
      }
      
      if (usedTexts.has(aiEntry.textEntry.id) || usedTexts.has(humanEntry.textEntry.id)) {
        console.error('Duplicate text detected in game set!', {
          aiId: aiEntry.textEntry.id,
          humanId: humanEntry.textEntry.id,
          round: i + 1
        });
        return null;
      }
      
      usedTexts.add(aiEntry.textEntry.id);
      usedTexts.add(humanEntry.textEntry.id);
      
      textPairs.push({
        aiText: this.mapTextEntryToDto(aiEntry.textEntry),
        humanText: this.mapTextEntryToDto(humanEntry.textEntry),
        round: i + 1,
      });
    }

    // Final verification: ensure all 20 texts are unique
    if (usedTexts.size !== 20) {
      console.error('Not all texts are unique in game set!', {
        expectedCount: 20,
        actualCount: usedTexts.size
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