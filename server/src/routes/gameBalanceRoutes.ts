import { Router, Response } from 'express';
import { GameBalanceService } from '../services/GameBalanceService';
import { protectAdmin, AuthenticatedRequest } from '../middleware/auth';

export function createGameBalanceRoutes(): Router {
  const router = Router();
  const gameBalanceService = GameBalanceService.getInstance();

  // GET /api/game-balance - Get current game balance configuration
  router.get('/', (_req, res) => {
    try {
      const config = gameBalanceService.getConfig();
      res.json(config);
    } catch (error) {
      console.error('Error getting game balance config:', error);
      res.status(500).json({ 
        error: 'Failed to get game balance configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // POST /api/game-balance/reload - Reload configuration from file (Admin only)
  router.post('/reload', protectAdmin, (_req: AuthenticatedRequest, res: Response) => {
    try {
      const config = gameBalanceService.reloadConfig();
      res.json({ 
        message: 'Game balance configuration reloaded successfully',
        config 
      });
    } catch (error) {
      console.error('Error reloading game balance config:', error);
      res.status(500).json({ 
        error: 'Failed to reload game balance configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  return router;
}