import { Router, Request, Response } from 'express';
import { GameConfigService } from '../services/GameConfigService';
import { protectAdmin, AuthenticatedRequest } from '../middleware/auth';
import { PrismaClient } from '@prisma/client';

export function createGameConfigRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const gameConfigService = GameConfigService.getInstance(prisma);

  // GET /api/game-config - Get current game configuration (Public for FE)
  router.get('/', async (_req: Request, res: Response) => {
    try {
      const config = await gameConfigService.getConfig();
      res.json(config);
    } catch (error) {
      console.error('Error getting game config:', error);
      res.status(500).json({ 
        error: 'Failed to get game configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // POST /api/game-config - Update game configuration (Admin only)
  router.post('/', protectAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { contentPairCount, challengeTargetScore } = req.body;
      
      if (contentPairCount !== undefined && (typeof contentPairCount !== 'number' || contentPairCount < 1 || contentPairCount > 50)) {
        res.status(400).json({
          error: 'Invalid contentPairCount. Must be a number between 1 and 50.'
        });
        return;
      }
      
      if (challengeTargetScore !== undefined && (typeof challengeTargetScore !== 'number' || challengeTargetScore < 1 || challengeTargetScore > 100)) {
        res.status(400).json({
          error: 'Invalid challengeTargetScore. Must be a number between 1 and 100.'
        });
        return;
      }

      const updatedConfig = await gameConfigService.updateConfig({
        contentPairCount,
        challengeTargetScore
      });

      res.json({
        message: 'Game configuration updated successfully',
        config: updatedConfig
      });
    } catch (error) {
      console.error('Error updating game config:', error);
      res.status(500).json({
        error: 'Failed to update game configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /api/game-config/history - Get configuration history (Admin only)
  router.get('/history', protectAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const history = await gameConfigService.getConfigHistory();
      res.json(history);
    } catch (error) {
      console.error('Error getting game config history:', error);
      res.status(500).json({ 
        error: 'Failed to get game configuration history',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  return router;
}