import express from 'express';
import cors from 'cors';
import { PrismaConnection } from './config/prisma';
import { PrismaTextRepository } from './repositories/PrismaTextRepository';
import { TextService } from './services/TextService';
import { createTextRoutes } from './routes/textRoutes';
import { AppConfig } from './types/config';

export class App {
  private app: express.Application;
  private textService!: TextService;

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
    const textRepository = new PrismaTextRepository(prismaConnection.getClient());
    this.textService = new TextService(textRepository);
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

      // Start server
      this.app.listen(this.config.server.port, () => {
        console.log(`Server running on port ${this.config.server.port}`);
        console.log(`Environment: ${this.config.nodeEnv}`);
        console.log(`Database: PostgreSQL via Prisma`);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  public async stop(): Promise<void> {
    try {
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