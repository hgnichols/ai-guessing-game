// Vercel serverless function entry point for Express app
const { App } = require('../server/dist/app');

// Load configuration from environment variables
const config = {
  database: {
    uri: process.env.DATABASE_URL
  },
  server: {
    port: process.env.PORT || 3001,
    cors: {
      origin: process.env.CORS_ORIGIN?.split(',') || ['*'],
      credentials: true
    }
  },
  nodeEnv: process.env.NODE_ENV || 'production'
};

// Create the app instance
const app = new App(config);

// Initialize the app
let appInstance;
const initApp = async () => {
  if (!appInstance) {
    await app.start();
    appInstance = app.getExpressApp();
  }
  return appInstance;
};

// Export the handler for Vercel
module.exports = async (req, res) => {
  const expressApp = await initApp();
  return expressApp(req, res);
};