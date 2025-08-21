import fs from 'fs';
import path from 'path';

export interface GameBalanceConfig {
  challenge: {
    targetScore: number;
    maxAttempts: number;
  };
  classic: {
    totalRounds: number;
  };
  daily: {
    note: string;
  };
}

export class GameBalanceService {
  private static instance: GameBalanceService;
  private balanceConfig: GameBalanceConfig | null = null;
  private readonly balanceFilePath: string;

  private constructor() {
    this.balanceFilePath = path.join(__dirname, '../../game-balance.json');
  }

  public static getInstance(): GameBalanceService {
    if (!GameBalanceService.instance) {
      GameBalanceService.instance = new GameBalanceService();
    }
    return GameBalanceService.instance;
  }

  private getDefaultConfig(): GameBalanceConfig {
    return {
      challenge: {
        targetScore: 8,
        maxAttempts: 12
      },
      classic: {
        totalRounds: 10
      },
      daily: {
        note: "Daily mode uses the number of text pairs from the daily game data"
      }
    };
  }

  private loadConfig(): GameBalanceConfig {
    try {
      if (!fs.existsSync(this.balanceFilePath)) {
        console.log('Game balance config not found, creating default configuration...');
        const defaultConfig = this.getDefaultConfig();
        this.saveConfig(defaultConfig);
        return defaultConfig;
      }

      const data = fs.readFileSync(this.balanceFilePath, 'utf8');
      const config = JSON.parse(data) as GameBalanceConfig;
      
      // Validate the configuration
      this.validateConfig(config);
      
      return config;
    } catch (error) {
      console.error('Error loading game balance config, using defaults:', error);
      return this.getDefaultConfig();
    }
  }

  private validateConfig(config: any): void {
    if (!config.challenge || typeof config.challenge.targetScore !== 'number' || typeof config.challenge.maxAttempts !== 'number') {
      throw new Error('Invalid challenge mode configuration');
    }
    
    if (!config.classic || typeof config.classic.totalRounds !== 'number') {
      throw new Error('Invalid classic mode configuration');
    }

    if (config.challenge.targetScore <= 0 || config.challenge.maxAttempts <= 0) {
      throw new Error('Challenge mode values must be positive');
    }

    if (config.classic.totalRounds <= 0) {
      throw new Error('Classic mode total rounds must be positive');
    }

    if (config.challenge.targetScore > config.challenge.maxAttempts) {
      throw new Error('Challenge target score cannot be greater than max attempts');
    }
  }

  private saveConfig(config: GameBalanceConfig): void {
    try {
      fs.writeFileSync(this.balanceFilePath, JSON.stringify(config, null, 2));
    } catch (error) {
      console.error('Error saving game balance config:', error);
      throw error;
    }
  }

  public getConfig(): GameBalanceConfig {
    if (!this.balanceConfig) {
      this.balanceConfig = this.loadConfig();
    }
    return this.balanceConfig;
  }

  public reloadConfig(): GameBalanceConfig {
    this.balanceConfig = this.loadConfig();
    return this.balanceConfig;
  }

  public getChallengeConfig() {
    return this.getConfig().challenge;
  }

  public getClassicConfig() {
    return this.getConfig().classic;
  }
}