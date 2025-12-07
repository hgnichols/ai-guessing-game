import express from 'express';
import cors from 'cors';
import { PrismaConnection } from './config/prisma';
import { PrismaTextRepository } from './repositories/PrismaTextRepository';
import { PrismaDailyGameSetRepository } from './repositories/PrismaDailyGameSetRepository';
import { TextService } from './services/TextService';
import { DailyGameService } from './services/DailyGameService';
import { DailyPictureGameService } from './services/DailyPictureGameService';
import { SchedulerService } from './services/SchedulerService';
import { createTextRoutes } from './routes/textRoutes';
import { createDailyGameRoutes } from './routes/dailyGameRoutes';
import { createGameBalanceRoutes } from './routes/gameBalanceRoutes';
import { createGameConfigRoutes } from './routes/gameConfigRoutes';
import { createPlayerStatsRoutes } from './routes/playerStatsRoutes';
import { createImageRoutes } from './routes/imageRoutes';
import { AppConfig } from './types/config';

export class App {
  private app: express.Application;
  private textService!: TextService;
  private dailyGameService!: DailyGameService;
  private dailyPictureGameService!: DailyPictureGameService;
  private schedulerService!: SchedulerService;

  constructor(private config: AppConfig) {
    this.app = express();
    this.setupMiddleware();
    this.initializeServices();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // CORS configuration
    this.app.use(cors({
      origin: this.config.server.cors.origin,
      credentials: this.config.server.cors.credentials
    }));

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request logging middleware
    this.app.use((req, _res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });
  }

  private initializeServices(): void {
    const prismaConnection = PrismaConnection.getInstance();
    const prismaClient = prismaConnection.getClient();

    // Initialize repositories
    const textRepository = new PrismaTextRepository(prismaClient);
    const dailyGameSetRepository = new PrismaDailyGameSetRepository(prismaClient);

    // Initialize services
    this.textService = new TextService(textRepository);
    this.dailyGameService = new DailyGameService(dailyGameSetRepository, textRepository);
    this.dailyPictureGameService = new DailyPictureGameService(prismaClient);
    this.schedulerService = new SchedulerService(this.dailyGameService, this.dailyPictureGameService, prismaClient);
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get('/health', (_req, res) => {
      res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: this.config.nodeEnv
      });
    });

    // API routes
    this.app.use('/api/text', createTextRoutes(this.textService));
    this.app.use('/api/daily-game', createDailyGameRoutes(this.dailyGameService, this.dailyPictureGameService, this.schedulerService));
    this.app.use('/api/game-balance', createGameBalanceRoutes());
    this.app.use('/api/game-config', createGameConfigRoutes(PrismaConnection.getInstance().getClient()));
    this.app.use('/api/player-stats', createPlayerStatsRoutes(PrismaConnection.getInstance().getClient()));
    this.app.use('/api/images', createImageRoutes(PrismaConnection.getInstance().getClient()));

    // Debug endpoint to check configuration (remove in production later if needed)
    this.app.get('/api/debug/config', (_req, res) => {
      res.json({
        publicUrl: process.env.PUBLIC_URL,
        nodeEnv: process.env.NODE_ENV,
        port: process.env.PORT
      });
    });

    // 404 handler
    this.app.use('*', (_req, res) => {
      res.status(404).json({ error: 'Route not found' });
    });
  }

  private setupErrorHandling(): void {
    // Global error handler
    this.app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('Unhandled error:', error);

      res.status(500).json({
        error: this.config.nodeEnv === 'production'
          ? 'Internal server error'
          : error.message,
        timestamp: new Date().toISOString()
      });
    });
  }

  public async start(): Promise<void> {
    try {
      // Connect to database
      const prismaConnection = PrismaConnection.getInstance();
      await prismaConnection.connect();

      // Start scheduler for daily content generation
      this.schedulerService.start();

      // Start server
      this.app.listen(this.config.server.port, () => {
        console.log(`Server running on port ${this.config.server.port}`);
        console.log(`Environment: ${this.config.nodeEnv}`);
        console.log(`Database: PostgreSQL via Prisma`);
        console.log(`Daily game scheduler: Active`);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  public async stop(): Promise<void> {
    try {
      // Stop scheduler
      this.schedulerService.stop();

      // Disconnect from database
      const prismaConnection = PrismaConnection.getInstance();
      await prismaConnection.disconnect();
      console.log('Server stopped gracefully');
    } catch (error) {
      console.error('Error stopping server:', error);
    }
  }

  public getApp(): express.Application {
    return this.app;
  }
}