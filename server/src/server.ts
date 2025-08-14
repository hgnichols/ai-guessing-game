import { App } from './app';
import { AppConfig } from './types/config';

// Load configuration from environment variables
const config: AppConfig = {
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
    dbName: process.env.DB_NAME || 'ai-guessing-game'
  },
  server: {
    port: parseInt(process.env.PORT || '3001'),
    cors: {
      origin: process.env.NODE_ENV === 'production'
        ? process.env.CORS_ORIGIN?.split(',') || ['https://your-vercel-app.vercel.app']
        : ['http://localhost:3000'],
      credentials: true
    }
  },
  nodeEnv: process.env.NODE_ENV || 'development'
};

// Create and start the application
const app = new App(config);

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await app.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await app.stop();
  process.exit(0);
});

// Start the server
app.start().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});