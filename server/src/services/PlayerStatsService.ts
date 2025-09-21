import { PrismaClient } from '@prisma/client';

export interface PlayerStats {
  totalPlayers: number;
  totalGamesPlayed: number;
  averageScore: number;
  averageAccuracy: number;
  playersToday: number;
  playersThisWeek: number;
  gamesPlayedToday: number;
  gamesPlayedThisWeek: number;
  dailyStats: DailyPlayerStats[];
  scoreDistribution: ScoreDistribution[];
  recentActivity: RecentActivity[];
}

export interface DailyPlayerStats {
  date: string;
  playersCount: number;
  gamesPlayed: number;
  averageScore: number;
  averageAccuracy: number;
}

export interface ScoreDistribution {
  scoreRange: string;
  count: number;
  percentage: number;
}

export interface RecentActivity {
  date: string;
  hour: number;
  playersCount: number;
  gamesPlayed: number;
}

export class PlayerStatsService {
  private static instance: PlayerStatsService;
  
  constructor(private prisma: PrismaClient) {}

  public static getInstance(prisma: PrismaClient): PlayerStatsService {
    if (!PlayerStatsService.instance) {
      PlayerStatsService.instance = new PlayerStatsService(prisma);
    }
    return PlayerStatsService.instance;
  }

  public async getPlayerStats(days: number = 30): Promise<PlayerStats> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get all game results within the specified period
    const gameResults = await this.prisma.userGameResult.findMany({
      where: {
        completedAt: {
          gte: startDate
        }
      },
      include: {
        dailyGameSet: true
      },
      orderBy: {
        completedAt: 'desc'
      }
    });

    // Calculate basic stats for the period (used for averages)
    const averageScore = gameResults.length > 0
      ? gameResults.reduce((sum, result) => sum + result.score, 0) / gameResults.length
      : 0;
    const averageAccuracy = gameResults.length > 0
      ? gameResults.reduce((sum, result) => sum + result.accuracy, 0) / gameResults.length
      : 0;

    // Calculate time-based stats
    const { playersToday, gamesPlayedToday } = await this.getTodayStats();
    const { playersThisWeek, gamesPlayedThisWeek } = await this.getThisWeekStats();

    // Calculate daily stats
    const dailyStats = await this.calculateDailyStats(startDate);

    // Calculate score distribution
    const scoreDistribution = this.calculateScoreDistribution(gameResults);

    // Calculate recent activity (last 24 hours by hour)
    const recentActivity = await this.calculateRecentActivity();

    return {
      totalPlayers: await this.getTotalPlayersAllTime(),
      totalGamesPlayed: await this.getTotalGamesAllTime(),
      averageScore: Math.round(averageScore * 100) / 100,
      averageAccuracy: Math.round(averageAccuracy * 10000) / 100, // Convert to percentage
      playersToday,
      playersThisWeek,
      gamesPlayedToday,
      gamesPlayedThisWeek,
      dailyStats,
      scoreDistribution,
      recentActivity
    };
  }

  private async getTodayStats(): Promise<{ playersToday: number; gamesPlayedToday: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayResults = await this.prisma.userGameResult.findMany({
      where: {
        completedAt: {
          gte: today,
          lt: tomorrow
        }
      }
    });

    return {
      playersToday: new Set(todayResults.map(result => result.sessionId)).size,
      gamesPlayedToday: todayResults.length
    };
  }

  private async getThisWeekStats(): Promise<{ playersThisWeek: number; gamesPlayedThisWeek: number }> {
    const now = new Date();
    const startOfWeek = new Date(now);
    // Get start of week (Sunday)
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const weekResults = await this.prisma.userGameResult.findMany({
      where: {
        completedAt: {
          gte: startOfWeek
        }
      }
    });

    return {
      playersThisWeek: new Set(weekResults.map(result => result.sessionId)).size,
      gamesPlayedThisWeek: weekResults.length
    };
  }

  private async getTotalPlayersAllTime(): Promise<number> {
    const allResults = await this.prisma.userGameResult.findMany({
      select: {
        sessionId: true
      }
    });

    return new Set(allResults.map(result => result.sessionId)).size;
  }

  private async getTotalGamesAllTime(): Promise<number> {
    return await this.prisma.userGameResult.count();
  }

  private async calculateDailyStats(startDate: Date): Promise<DailyPlayerStats[]> {
    const dailyResults = await this.prisma.$queryRaw<Array<{
      date: string;
      players_count: bigint;
      games_played: bigint;
      average_score: number;
      average_accuracy: number;
    }>>`
      SELECT 
        DATE(completed_at) as date,
        COUNT(DISTINCT session_id) as players_count,
        COUNT(*) as games_played,
        AVG(score) as average_score,
        AVG(accuracy) as average_accuracy
      FROM user_game_results 
      WHERE completed_at >= ${startDate}
      GROUP BY DATE(completed_at)
      ORDER BY date DESC
    `;

    return dailyResults.map(result => ({
      date: result.date,
      playersCount: Number(result.players_count),
      gamesPlayed: Number(result.games_played),
      averageScore: Math.round(result.average_score * 100) / 100,
      averageAccuracy: Math.round(result.average_accuracy * 10000) / 100
    }));
  }

  private calculateScoreDistribution(gameResults: any[]): ScoreDistribution[] {
    const ranges = [
      { min: 0, max: 2, label: '0-2' },
      { min: 3, max: 5, label: '3-5' },
      { min: 6, max: 8, label: '6-8' },
      { min: 9, max: 12, label: '9-12' },
      { min: 13, max: 16, label: '13-16' },
      { min: 17, max: 20, label: '17-20' }
    ];

    const distribution = ranges.map(range => {
      const count = gameResults.filter(result => 
        result.score >= range.min && result.score <= range.max
      ).length;
      
      return {
        scoreRange: range.label,
        count,
        percentage: gameResults.length > 0 
          ? Math.round((count / gameResults.length) * 10000) / 100 
          : 0
      };
    });

    return distribution;
  }

  private async calculateRecentActivity(): Promise<RecentActivity[]> {
    const last24Hours = new Date();
    last24Hours.setHours(last24Hours.getHours() - 24);

    const hourlyResults = await this.prisma.$queryRaw<Array<{
      date: string;
      hour: number;
      players_count: bigint;
      games_played: bigint;
    }>>`
      SELECT 
        DATE(completed_at) as date,
        EXTRACT(HOUR FROM completed_at) as hour,
        COUNT(DISTINCT session_id) as players_count,
        COUNT(*) as games_played
      FROM user_game_results 
      WHERE completed_at >= ${last24Hours}
      GROUP BY DATE(completed_at), EXTRACT(HOUR FROM completed_at)
      ORDER BY date DESC, hour DESC
    `;

    return hourlyResults.map(result => ({
      date: result.date,
      hour: Number(result.hour),
      playersCount: Number(result.players_count),
      gamesPlayed: Number(result.games_played)
    }));
  }

  public async getTopPerformers(limit: number = 10): Promise<Array<{
    sessionId: string;
    gamesPlayed: number;
    averageScore: number;
    averageAccuracy: number;
    bestScore: number;
    lastPlayed: Date;
  }>> {
    const topPerformers = await this.prisma.$queryRaw<Array<{
      session_id: string;
      games_played: bigint;
      average_score: number;
      average_accuracy: number;
      best_score: number;
      last_played: Date;
    }>>`
      SELECT 
        session_id,
        COUNT(*) as games_played,
        AVG(score) as average_score,
        AVG(accuracy) as average_accuracy,
        MAX(score) as best_score,
        MAX(completed_at) as last_played
      FROM user_game_results 
      GROUP BY session_id
      HAVING COUNT(*) >= 3
      ORDER BY average_score DESC, average_accuracy DESC
      LIMIT ${limit}
    `;

    return topPerformers.map(performer => ({
      sessionId: performer.session_id,
      gamesPlayed: Number(performer.games_played),
      averageScore: Math.round(performer.average_score * 100) / 100,
      averageAccuracy: Math.round(performer.average_accuracy * 10000) / 100,
      bestScore: performer.best_score,
      lastPlayed: performer.last_played
    }));
  }
}