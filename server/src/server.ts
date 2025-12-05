import dotenv from 'dotenv';
const result = dotenv.config({ override: true });

console.log('Current working directory:', process.cwd());
if (result.error) {
  console.error('Error loading .env file:', result.error);
} else {
  console.log('.env file loaded successfully');
}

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
          // Discord Activity URLs
          /^https:\/\/.*\.discordsays\.com$/,
          // Current production URLs
          'https://ai-guessing-game-nine.vercel.app',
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