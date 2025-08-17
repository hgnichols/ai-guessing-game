# AI Guessing Game - Full Stack Application

A React TypeScript frontend with Node.js/Express backend that challenges users to distinguish between AI-generated and human-written text. Features a clean architecture with database abstraction for easy provider switching.

**🎮 Now Available as a Discord Activity!** Play directly in Discord channels while maintaining full web functionality.

## 🏗️ Architecture Overview

```
ai-guessing-game/
├── src/                    # React frontend
│   ├── components/         # React components
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript definitions
│   └── data/              # Static data (now replaced by API)
├── server/                # Node.js backend
│   ├── src/
│   │   ├── config/        # Database configuration
│   │   ├── models/        # MongoDB/Mongoose models
│   │   ├── repositories/  # Database abstraction layer
│   │   ├── services/      # Business logic
│   │   ├── routes/        # API endpoints
│   │   ├── types/         # TypeScript definitions
│   │   └── scripts/       # Utility scripts
│   └── dist/              # Compiled JavaScript (generated)
└── public/                # Static assets
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm 8+
- MongoDB (local or cloud instance)

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd ai-guessing-game
   npm run install:all
   ```

2. **Configure environment:**
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your MongoDB connection details
   ```

3. **Start MongoDB** (if running locally)

4. **Seed the database:**
   ```bash
   npm run server:seed
   ```

5. **Start development servers:**
   ```bash
   npm run dev
   ```

This will start:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## 🎮 Discord Activity

This game can be played as a Discord Activity! Users can play directly within Discord channels using an embedded iframe.

### Quick Discord Setup

1. **Set up Discord Application**: Follow the [Discord Activity Setup Guide](DISCORD_ACTIVITY_SETUP.md)
2. **Configure Environment**: Add your Discord Client ID to `.env`
3. **Deploy**: Discord Activities require HTTPS deployment
4. **Test**: The game automatically detects Discord environment and enables Discord features

### Discord Features

- **Automatic Detection**: Only activates Discord features when running in Discord
- **User Integration**: Shows Discord username and updates activity status
- **Seamless Experience**: Full game functionality preserved in Discord iframe
- **Web Compatibility**: Normal web functionality unaffected

For detailed setup instructions, see [DISCORD_ACTIVITY_SETUP.md](DISCORD_ACTIVITY_SETUP.md).

## 🎮 How to Play

1. **Start the Game**: Click "Start Game" on the homepage
2. **Read the Text Pairs**: Each round presents two versions of text on the same topic
3. **Make Your Choice**: Click on the text you think was written by AI
4. **Get Feedback**: See if you were correct and learn from the explanation
5. **Track Your Score**: Monitor your progress throughout the game
6. **View Results**: See your final score and review your performance

## 🛠️ Available Scripts

### Root Level Scripts
- `npm start` - Start React development server
- `npm run build` - Build React app for production
- `npm run dev` - Start both frontend and backend in development mode
- `npm run server` - Start backend development server only
- `npm run server:build` - Build backend TypeScript
- `npm run server:start` - Start production backend server
- `npm run server:seed` - Seed database with test data
- `npm run install:all` - Install dependencies for both frontend and backend

### Backend Scripts (in server/ directory)
- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run seed` - Seed database with test data
- `npm test` - Run tests
- `npm run lint` - Run ESLint

## 🗄️ Database Schema

### TextEntry
Stores individual text pieces with AI/human classification:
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
Links AI and human texts for game rounds:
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

## 🔌 API Endpoints

### Text Management
- `GET /api/text/entries` - List text entries (with filtering)
- `POST /api/text/entries` - Create new text entry
- `GET /api/text/entries/:id` - Get specific text entry
- `PUT /api/text/entries/:id` - Update text entry
- `DELETE /api/text/entries/:id` - Delete text entry

### Text Pairs
- `GET /api/text/pairs` - List text pairs
- `POST /api/text/pairs` - Create new text pair
- `GET /api/text/pairs/:id` - Get specific text pair
- `DELETE /api/text/pairs/:id` - Delete text pair

### Game API
- `GET /api/text/game/random-pairs?count=10&category=Technology` - Get random pairs for game
- `GET /api/text/categories` - Get available categories
- `GET /api/text/statistics` - Get database statistics

### System
- `GET /health` - Health check endpoint

## 🔄 Database Provider Switching

The backend uses a repository pattern that makes switching database providers simple:

1. **Create new repository** implementing `ITextRepository`:
   ```typescript
   export class PostgresTextRepository implements ITextRepository {
     // Implement all interface methods
   }
   ```

2. **Update service initialization** in [`server/src/app.ts`](server/src/app.ts):
   ```typescript
   const textRepository = new PostgresTextRepository();
   const textService = new TextService(textRepository);
   ```

3. **No changes needed** in routes, services, or business logic!

## 🏷️ Categories

The game includes text pairs across various domains:
- **Technology** - Quantum computing, AI, software development
- **Nature Description** - Landscapes, weather, natural phenomena  
- **Cooking** - Recipes, techniques, ingredients
- **Economics** - Policy, markets, financial analysis
- **Literature** - Character analysis, themes, literary devices
- **History** - Treaties, events, historical significance
- **Architecture** - Design principles, sustainability, aesthetics
- **Medicine** - Clinical trials, treatments, pharmaceuticals
- **Astronomy** - Celestial phenomena, space science
- **Psychology** - Cognitive biases, behavior, research findings
- **Biology** - Ecosystems, biodiversity, species studies

## 🧪 Testing

### Backend Testing
```bash
cd server
npm test
```

### Frontend Testing
```bash
npm test
```

## 🚀 Production Deployment

### Backend
```bash
cd server
npm run build
npm start
```

### Frontend
```bash
npm run build
# Serve the build/ directory with your preferred web server
```

## 🔧 Environment Variables

### Backend (.env)
```bash
MONGODB_URI=mongodb://localhost:27017
DB_NAME=ai-guessing-game
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Text samples curated from various domains to provide diverse training data
- Built with modern web technologies: React, TypeScript, Node.js, Express, MongoDB
- Designed with clean architecture principles for maintainability and extensibility
