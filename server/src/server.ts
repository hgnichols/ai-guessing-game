import { App } from './app';
import { AppConfig } from './types/config';

// Load configuration from environment variables
const config: AppConfig = {
  server: {
    port: parseInt(process.env.PORT || '3001'),
    cors: {
      origin: process.env.NODE_ENV === 'production'
        ? process.env.CORS_ORIGIN?.split(',').map(origin => {
            const trimmed = origin.trim();
            // Convert wildcard patterns to RegExp
            if (trimmed.includes('*')) {
              const pattern = trimmed
                .replace(/\./g, '\\.')
                .replace(/\*/g, '.*');
              return new RegExp(`^${pattern}$`);
            }
            return trimmed;
          }) || [
            // Default fallbacks - these patterns will match any Vercel deployment
            /^https:\/\/.*\.vercel\.app$/,
            /^https:\/\/.*-.*\.vercel\.app$/,
            // Current production URLs
            'https://ai-guessing-game-nine.vercel.app',
            'https://ai-guessing-game-n28mu74e5-hgnichols-projects.vercel.app'
          ]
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