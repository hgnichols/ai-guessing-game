import { Router, Request, Response } from 'express';
import { TextService } from '../services/TextService';
import { CreateTextEntryDto, CreateTextPairDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';

export function createTextRoutes(textService: TextService): Router {
  const router = Router();

  // Text Entry routes
  router.post('/entries', async (req: Request, res: Response) => {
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
      
      if (req.query.category) {
        filter.category = req.query.category as string;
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

  router.put('/entries/:id', async (req: Request, res: Response) => {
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

  router.delete('/entries/:id', async (req: Request, res: Response) => {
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

  // Text Pair routes
  router.post('/pairs', async (req: Request, res: Response) => {
    try {
      const data: CreateTextPairDto = req.body;
      const textPair = await textService.createTextPair(data);
      res.status(201).json(textPair);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.get('/pairs/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const textPair = await textService.getTextPairById(id);
      
      if (!textPair) {
        return res.status(404).json({ error: 'Text pair not found' });
      }
      
      return res.json(textPair);
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/pairs', async (req: Request, res: Response) => {
    try {
      const filter: { category?: string; limit?: number; offset?: number } = {};
      
      if (req.query.category) {
        filter.category = req.query.category as string;
      }
      
      if (req.query.limit) {
        filter.limit = parseInt(req.query.limit as string);
      }
      
      if (req.query.offset) {
        filter.offset = parseInt(req.query.offset as string);
      }

      const textPairs = await textService.getAllTextPairs(filter);
      res.json(textPairs);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.delete('/pairs/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const deleted = await textService.deleteTextPair(id);
      
      if (!deleted) {
        return res.status(404).json({ error: 'Text pair not found' });
      }
      
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ error: (error as Error).message });
    }
  });

  // Game-specific routes
  router.get('/game/random-pairs', async (req: Request, res: Response) => {
    try {
      const count = parseInt(req.query.count as string) || 10;
      const category = req.query.category as string;
      
      const gameData = await textService.getGameData(count, category);
      res.json(gameData);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.get('/categories', async (_req: Request, res: Response) => {
    try {
      const categories = await textService.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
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