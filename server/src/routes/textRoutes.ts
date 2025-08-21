import { Router, Request, Response } from 'express';
import { TextService } from '../services/TextService';
import { CreateTextEntryDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';
import { protectAdmin } from '../middleware/auth';

export function createTextRoutes(textService: TextService): Router {
  const router = Router();

  // Text Entry routes - PROTECTED (Admin only)
  router.post('/entries', protectAdmin, async (req: Request, res: Response) => {
    try {
      const data: CreateTextEntryDto = req.body;
      const textEntry = await textService.createTextEntry(data);
      res.status(201).json(textEntry);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.get('/entries/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const textEntry = await textService.getTextEntryById(id);
      
      if (!textEntry) {
        return res.status(404).json({ error: 'Text entry not found' });
      }
      
      return res.json(textEntry);
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/entries', async (req: Request, res: Response) => {
    try {
      const filter: TextEntryFilter = {};
      
      if (req.query.isAI !== undefined) {
        filter.isAI = req.query.isAI === 'true';
      }
      
      if (req.query.limit) {
        filter.limit = parseInt(req.query.limit as string);
      }
      
      if (req.query.offset) {
        filter.offset = parseInt(req.query.offset as string);
      }

      const textEntries = await textService.getAllTextEntries(filter);
      res.json(textEntries);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.put('/entries/:id', protectAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const data: UpdateTextEntryDto = req.body;
      const textEntry = await textService.updateTextEntry(id, data);
      
      if (!textEntry) {
        return res.status(404).json({ error: 'Text entry not found' });
      }
      
      return res.json(textEntry);
    } catch (error) {
      return res.status(400).json({ error: (error as Error).message });
    }
  });

  router.delete('/entries/:id', protectAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const deleted = await textService.deleteTextEntry(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Text entry not found' });
      }
      
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  });

  // Game-specific routes
  router.get('/game/random-texts', async (_req: Request, res: Response) => {
    try {
      const gameData = await textService.getGameData();
      res.json(gameData);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.get('/random/:type', async (req: Request, res: Response) => {
    try {
      const { type } = req.params;
      const count = parseInt(req.query.count as string) || 1;
      
      if (type !== 'ai' && type !== 'human') {
        return res.status(400).json({ error: 'Type must be "ai" or "human"' });
      }
      
      const isAI = type === 'ai';
      const textEntries = await textService.getRandomTextEntries(count, isAI);
      return res.json(textEntries);
    } catch (error) {
      return res.status(400).json({ error: (error as Error).message });
    }
  });

  router.get('/statistics', async (_req: Request, res: Response) => {
    try {
      const stats = await textService.getStatistics();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}