import { Router, Response } from 'express';
import { PlayerStatsService } from '../services/PlayerStatsService';
import { protectAdmin, AuthenticatedRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

export function createPlayerStatsRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const playerStatsService = PlayerStatsService.getInstance(prisma);

  // GET /api/player-stats - Get player statistics (Admin only)
  router.get('/', protectAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      
      if (isNaN(days) || days < 1 || days > 365) {
        res.status(400).json({
          error: 'Invalid days parameter. Must be a number between 1 and 365.'
        });
        return;
      }

      const stats = await playerStatsService.getPlayerStats(days);
      res.json(stats);
    } catch (error) {
      console.error('Error getting player stats:', error);
      res.status(500).json({ 
        error: 'Failed to get player statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /api/player-stats/top-performers - Get top performing players (Admin only)
  router.get('/top-performers', protectAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      
      if (isNaN(limit) || limit < 1 || limit > 100) {
        res.status(400).json({
          error: 'Invalid limit parameter. Must be a number between 1 and 100.'
        });
        return;
      }

      const topPerformers = await playerStatsService.getTopPerformers(limit);
      res.json(topPerformers);
    } catch (error) {
      console.error('Error getting top performers:', error);
      res.status(500).json({ 
        error: 'Failed to get top performers',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /api/player-stats/summary - Get quick summary stats (Admin only)
  router.get('/summary', protectAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const stats = await playerStatsService.getPlayerStats(7); // Last 7 days
      
      // Return a simplified summary
      const summary = {
        totalPlayers: stats.totalPlayers,
        playersToday: stats.playersToday,
        playersThisWeek: stats.playersThisWeek,
        totalGamesPlayed: stats.totalGamesPlayed,
        gamesPlayedToday: stats.gamesPlayedToday,
        gamesPlayedThisWeek: stats.gamesPlayedThisWeek,
        averageScore: stats.averageScore,
        averageAccuracy: stats.averageAccuracy
      };

      res.json(summary);
    } catch (error) {
      console.error('Error getting player stats summary:', error);
      res.status(500).json({ 
        error: 'Failed to get player statistics summary',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  return router;
}