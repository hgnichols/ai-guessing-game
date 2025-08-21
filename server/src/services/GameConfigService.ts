import { PrismaClient } from '@prisma/client';

export interface GameConfigData {
  contentPairCount: number;
  challengeTargetScore: number;
}

export class GameConfigService {
  private static instance: GameConfigService;
  private prisma: PrismaClient;

  private constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  static getInstance(prisma?: PrismaClient): GameConfigService {
    if (!GameConfigService.instance) {
      if (!prisma) {
        throw new Error('Prisma client required for first initialization');
      }
      GameConfigService.instance = new GameConfigService(prisma);
    }
    return GameConfigService.instance;
  }

  /**
   * Get the current game configuration
   * Creates default config if none exists
   */
  async getConfig(): Promise<GameConfigData> {
    try {
      // Try to get the latest config
      const config = await this.prisma.gameConfig.findFirst({
        orderBy: { createdAt: 'desc' }
      });

      if (config) {
        return {
          contentPairCount: config.contentPairCount,
          challengeTargetScore: config.challengeTargetScore
        };
      }

      // Create default config if none exists
      console.log('No game config found, creating default configuration');
      const defaultConfig = await this.createDefaultConfig();
      return {
        contentPairCount: defaultConfig.contentPairCount,
        challengeTargetScore: defaultConfig.challengeTargetScore
      };
    } catch (error) {
      console.error('Error getting game config:', error);
      // Return hardcoded defaults as fallback
      return {
        contentPairCount: 12,
        challengeTargetScore: 8
      };
    }
  }

  /**
   * Update game configuration
   */
  async updateConfig(data: Partial<GameConfigData>): Promise<GameConfigData> {
    const currentConfig = await this.getConfig();
    
    const newConfig = await this.prisma.gameConfig.create({
      data: {
        contentPairCount: data.contentPairCount ?? currentConfig.contentPairCount,
        challengeTargetScore: data.challengeTargetScore ?? currentConfig.challengeTargetScore
      }
    });

    return {
      contentPairCount: newConfig.contentPairCount,
      challengeTargetScore: newConfig.challengeTargetScore
    };
  }

  /**
   * Create default configuration
   */
  private async createDefaultConfig() {
    return await this.prisma.gameConfig.create({
      data: {
        contentPairCount: 12,
        challengeTargetScore: 8
      }
    });
  }

  /**
   * Get configuration history
   */
  async getConfigHistory(limit: number = 10) {
    return await this.prisma.gameConfig.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}