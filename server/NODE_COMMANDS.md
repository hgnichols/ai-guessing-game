# Node.js Commands Documentation

This document contains all available Node.js commands and scripts for the AI Guessing Game server.

## NPM Scripts (from package.json)

### Development Commands
```bash
# Start development server with hot reload
npm run dev

# Build the TypeScript project
npm run build

# Start production server (requires build first)
npm start

# Clean build directory
npm run clean
```

### Database Commands
```bash
# Seed the database with initial data
npm run seed

# Generate Prisma client
npx prisma generate

# Deploy database migrations
npx prisma migrate deploy

# Create a new migration
npx prisma migrate dev --name <migration-name>

# Reset database (WARNING: This will delete all data)
npx prisma migrate reset

# View database in Prisma Studio
npx prisma studio
```

### Testing Commands
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

### Code Quality Commands
```bash
# Run ESLint
npm run lint

# Fix ESLint issues automatically
npm run lint:fix
```

### Railway Deployment Commands
```bash
# Build for Railway deployment
npm run railway:build

# Start for Railway deployment
npm run railway:start
```

## Custom Node Scripts

### 1. Player Statistics Script
**File:** `get-player-stats.js`
**Command:** `node get-player-stats.js`

**Description:** Retrieves comprehensive player statistics from the database.

**Output includes:**
- Total players (all time)
- Total games played
- Players today/this week
- Games played today/this week
- Average score and accuracy (30 days)
- Daily breakdown (last 7 days)
- Top performers (minimum 3 games)

**Example:**
```bash
cd server
node get-player-stats.js
```

### 2. Create New Game Set Script
**File:** `create-new-game-set.js`
**Command:** `node create-new-game-set.js`

**Description:** Creates a new daily game set with AI and human text pairs.

**Example:**
```bash
cd server
node create-new-game-set.js
```

### 3. Update Game Balance Script
**File:** `update-game-balance.js`
**Command:** `node update-game-balance.js`

**Description:** Updates game balance settings and configurations.

**Example:**
```bash
cd server
node update-game-balance.js
```

## API Endpoints

### Player Statistics API (Admin Only)
```bash
# Get comprehensive player statistics (default: last 30 days)
GET /api/player-stats

# Get player statistics for specific number of days
GET /api/player-stats?days=7

# Get top performers
GET /api/player-stats/top-performers?limit=10

# Get quick summary statistics
GET /api/player-stats/summary
```

### Game Configuration API (Admin Only)
```bash
# Get current game configuration
GET /api/game-config

# Update game configuration
POST /api/game-config

# Get configuration history
GET /api/game-config/history
```

### Daily Game API
```bash
# Get today's game set
GET /api/daily-game

# Submit game results
POST /api/daily-game/results
```

## Environment Setup

### Required Environment Variables
Create a `.env` file in the server directory with:
```env
DATABASE_URL="your-postgresql-connection-string"
OPENAI_API_KEY="your-openai-api-key"
NODE_ENV="development"
PORT=3001
ADMIN_SECRET="your-admin-secret"
```

### Installation
```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed database (optional)
npm run seed
```

## Common Workflows

### Starting Development
```bash
cd server
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### Building for Production
```bash
cd server
npm run build
npm start
```

### Getting Player Statistics
```bash
cd server
node get-player-stats.js
```

### Database Management
```bash
# View database
npx prisma studio

# Create new migration
npx prisma migrate dev --name add_new_feature

# Reset database (development only)
npx prisma migrate reset
```

## Troubleshooting

### Common Issues

1. **Prisma Client Not Generated**
   ```bash
   npx prisma generate
   ```

2. **Database Connection Issues**
   - Check your `DATABASE_URL` in `.env`
   - Ensure PostgreSQL is running
   - Verify database credentials

3. **Build Errors**
   ```bash
   npm run clean
   npm run build
   ```

4. **Port Already in Use**
   - Change `PORT` in `.env`
   - Or kill the process using the port

### Logs and Debugging
- Development logs are shown in console when running `npm run dev`
- Production logs can be viewed with `pm2 logs` if using PM2
- Database queries can be logged by setting `log: ["query"]` in Prisma client

## Notes

- All admin endpoints require authentication with `ADMIN_SECRET`
- Player statistics script works with large datasets efficiently
- Database uses PostgreSQL with Prisma ORM
- TypeScript is used for type safety
- Jest is configured for testing