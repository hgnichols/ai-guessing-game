import { Router, Request, Response } from 'express';
import { DailyGameService } from '../services/DailyGameService';
import { DailyPictureGameService } from '../services/DailyPictureGameService';
import { SchedulerService } from '../services/SchedulerService';
import { CreateUserGameResultDto } from '../types/text';
import { protectAdmin, AuthenticatedRequest } from '../middleware/auth';
import { buildNextReleasePayload } from '../config/scheduleConfig';

export function createDailyGameRoutes(
  dailyGameService: DailyGameService,
  dailyPictureGameService: DailyPictureGameService,
  schedulerService: SchedulerService
): Router {
  const router = Router();

  // Get today's game data
  router.get('/today', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;
      const gameData = await dailyGameService.getTodayGameData(sessionId);

      if (!gameData) {
        res.status(404).json({ error: 'No game available for today' });
        return;
      }

      res.json({
        ...gameData,
        ...buildNextReleasePayload(),
      });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get game data for a specific date
  router.get('/date/:date', async (req: Request, res: Response): Promise<void> => {
    try {
      const { date } = req.params;
      const sessionId = req.headers['x-session-id'] as string;
      const gameDate = new Date(date);

      if (isNaN(gameDate.getTime())) {
        res.status(400).json({ error: 'Invalid date format' });
        return;
      }

      const gameData = await dailyGameService.getDailyGameSetRepository().getDailyGameData(gameDate);

      if (!gameData) {
        res.status(404).json({ error: 'No game available for this date' });
        return;
      }

      // Check for user results if session ID provided
      if (sessionId) {
        const userResult = await dailyGameService.getUserGameResultByDate(sessionId, gameDate);
        if (userResult) {
          gameData.userResult = userResult;
        }
      }

      res.json(gameData);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Save user game result
  router.post('/results', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;

      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const data: CreateUserGameResultDto = {
        ...req.body,
        sessionId
      };

      const result = await dailyGameService.saveUserGameResult(data);

      if (!result) {
        res.status(400).json({ error: 'Failed to save game result' });
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get user's result for today
  router.get('/results/today', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;

      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const result = await dailyGameService.getTodayUserResult(sessionId);

      if (!result) {
        res.status(404).json({ error: 'No result found for today' });
        return;
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get user's result for a specific date
  router.get('/results/date/:date', async (req: Request, res: Response): Promise<void> => {
    try {
      const { date } = req.params;
      const sessionId = req.headers['x-session-id'] as string;

      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const gameDate = new Date(date);

      if (isNaN(gameDate.getTime())) {
        res.status(400).json({ error: 'Invalid date format' });
        return;
      }

      const result = await dailyGameService.getUserGameResultByDate(sessionId, gameDate);

      if (!result) {
        res.status(404).json({ error: 'No result found for this date' });
        return;
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Check if new content is available for user
  router.get('/new-content', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;

      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const hasNewContent = await dailyGameService.hasNewContentForUser(sessionId);

      res.json({ hasNewContent });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Generate session ID
  router.post('/session', async (_req: Request, res: Response) => {
    try {
      const sessionId = dailyGameService.generateSessionId();
      res.json({ sessionId });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Admin routes for scheduler management - PROTECTED
  router.post('/admin/generate-content', protectAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      console.log('Admin triggered daily content generation');
      await schedulerService.triggerDailyContentGeneration();
      res.json({
        message: 'Daily content generation triggered successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Admin content generation failed:', error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/admin/scheduler-status', protectAdmin, async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const status = schedulerService.getStatus();
      res.json({
        ...status,
        timestamp: new Date().toISOString(),
        authenticated: true
      });
    } catch (error) {
      console.error('Admin scheduler status check failed:', error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get game statistics
  router.get('/statistics', async (_req: Request, res: Response) => {
    try {
      const stats = await dailyGameService.getGameSetStatistics();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get daily average score
  router.get('/average-score/today', async (_req: Request, res: Response) => {
    try {
      const averageScore = await dailyGameService.getTodayAverageScore();

      // Return 0 if no scores available instead of error
      res.json({ averageScore: averageScore ?? 0 });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get daily average score for a specific date
  router.get('/average-score/date/:date', async (req: Request, res: Response) => {
    try {
      const { date } = req.params;
      const gameDate = new Date(date);

      if (isNaN(gameDate.getTime())) {
        res.status(400).json({ error: 'Invalid date format' });
        return;
      }

      const averageScore = await dailyGameService.getDailyAverageScore(gameDate);

      if (averageScore === null) {
        res.status(404).json({ error: 'No scores available for this date' });
        return;
      }

      res.json({ averageScore });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Picture Game Endpoints

  // Get today's picture game data
  router.get('/today/picture', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;
      const gameData = await dailyPictureGameService.getLatestGameData(sessionId);

      if (!gameData) {
        res.status(404).json({ error: 'No picture game available for today' });
        return;
      }

      res.json({
        ...gameData,
        ...buildNextReleasePayload(),
      });
    } catch (error) {
      console.error('❌ Error in /today/picture endpoint:', error);
      if (error instanceof Error) {
        console.error('Stack:', error.stack);
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Save user picture game result
  router.post('/results/picture', async (req: Request, res: Response): Promise<void> => {
    try {
      const sessionId = req.headers['x-session-id'] as string;

      if (!sessionId) {
        res.status(400).json({ error: 'Session ID is required' });
        return;
      }

      const data = {
        ...req.body,
        sessionId
      };

      const result = await dailyPictureGameService.saveUserResult(data);

      if (!result) {
        res.status(400).json({ error: 'Failed to save picture game result' });
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Get daily average score for picture game
  router.get('/average-score/today/picture', async (_req: Request, res: Response) => {
    try {
      const averageScore = await dailyPictureGameService.getDailyAverageScore();

      // Return 0 if no scores available instead of error
      res.json({ averageScore: averageScore ?? 0 });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}
