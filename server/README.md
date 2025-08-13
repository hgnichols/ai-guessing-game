# AI Guessing Game - Backend Server

A Node.js/Express backend with MongoDB storage for the AI Guessing Game. Features a clean architecture with database abstraction layer for easy provider switching.

## Architecture

The backend follows a layered architecture pattern:

```
src/
├── config/          # Database and app configuration
├── models/          # MongoDB/Mongoose models
├── repositories/    # Database abstraction layer
│   └── interfaces/  # Repository interfaces
├── services/        # Business logic layer
├── routes/          # API route handlers
├── types/           # TypeScript type definitions
└── scripts/         # Utility scripts (seeding, etc.)
```

## Key Features

- **Database Abstraction**: Repository pattern allows easy switching between database providers
- **MongoDB Integration**: Uses Mongoose for MongoDB operations
- **TypeScript**: Full TypeScript support with strict type checking
- **RESTful API**: Clean REST endpoints for text management
- **Seed Data**: Pre-populated test data for development
- **CORS Support**: Configured for frontend integration

## API Endpoints

### Text Entries
- `POST /api/text/entries` - Create a new text entry
- `GET /api/text/entries` - Get all text entries (with filtering)
- `GET /api/text/entries/:id` - Get specific text entry
- `PUT /api/text/entries/:id` - Update text entry
- `DELETE /api/text/entries/:id` - Delete text entry

### Text Pairs
- `POST /api/text/pairs` - Create a new text pair
- `GET /api/text/pairs` - Get all text pairs
- `GET /api/text/pairs/:id` - Get specific text pair
- `DELETE /api/text/pairs/:id` - Delete text pair

### Game Endpoints
- `GET /api/text/game/random-pairs?count=10&category=Technology` - Get random pairs for game
- `GET /api/text/categories` - Get all available categories
- `GET /api/text/statistics` - Get database statistics

### Health Check
- `GET /health` - Server health status

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB connection details
   ```

3. **Start MongoDB**
   Make sure MongoDB is running locally or update MONGODB_URI in .env

4. **Seed Database**
   ```bash
   npm run seed
   ```

5. **Development Mode**
   ```bash
   npm run dev
   ```

6. **Production Build**
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

- `MONGODB_URI` - MongoDB connection string (default: mongodb://localhost:27017)
- `DB_NAME` - Database name (default: ai-guessing-game)
- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `CORS_ORIGIN` - Allowed CORS origins (default: http://localhost:3000)

## Database Schema

### TextEntry
```typescript
{
  id: string;
  content: string;
  isAI: boolean;
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### TextPair
```typescript
{
  id: string;
  aiText: TextEntry;
  humanText: TextEntry;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}
```

## Switching Database Providers

The repository pattern makes it easy to switch database providers:

1. Create a new repository class implementing `ITextRepository`
2. Update the service initialization in `app.ts`
3. No changes needed in routes or business logic

Example:
```typescript
// For PostgreSQL
const textRepository = new PostgresTextRepository();
const textService = new TextService(textRepository);
```

## Development Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run seed` - Seed database with test data
- `npm run clean` - Clean build directory
- `npm test` - Run tests
- `npm run lint` - Run ESLint

## Testing

The backend includes comprehensive test coverage for:
- Repository layer
- Service layer
- API endpoints
- Database operations

Run tests with:
```bash
npm test