const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const DEFAULT_DATABASE_URL =
  'prisma+postgres://accelerate.prisma-data.net/?api_key=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqd3RfaWQiOjEsInNlY3VyZV9rZXkiOiJza19oRURKQ1VjTTRlWlVDWVZWTUtQQ0oiLCJhcGlfa2V5IjoiMDFLMkoxNzlBNUdKOThER1RQNEROUTJKNFciLCJ0ZW5hbnRfaWQiOiI4NTZiYzNlNWE0OWUyM2M5M2RiMDAxMmVkZjVmZTI2MWQ5NTAyMmY3MzM2OWExZWFhNjZiZWJjOTU2OGRiNGEyIiwiaW50ZXJuYWxfc2VjcmV0IjoiNDQ3MWYyZDItOWEyZi00MDY3LTllYTMtMDdkZmFjYmFjOWU0In0.sDTnW_HIwDnfeGK6RnoTW0GbYUvKKZdxKJBvh1DlOm0';

const resolvedDatabaseUrl =
  (process.env.PLAYER_STATS_DATABASE_URL && process.env.PLAYER_STATS_DATABASE_URL.trim()) ||
  DEFAULT_DATABASE_URL;

process.env.DATABASE_URL = resolvedDatabaseUrl;

const protocol = resolvedDatabaseUrl.split('://')[0] || 'unknown';
console.log(`Using stats database URL protocol: ${protocol}`);

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const formatNumber = (value = 0, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

async function getTotals() {
  const totalGames = await prisma.userGameResult.count();

  const totalPlayersResult = await prisma.$queryRaw`
    SELECT COUNT(DISTINCT "sessionId") AS total_players
    FROM user_game_results
  `;

  const totalPlayers = Number(totalPlayersResult?.[0]?.total_players || 0);

  return { totalGames, totalPlayers };
}

async function getTodayStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const todayResults = await prisma.userGameResult.findMany({
    where: {
      completedAt: {
        gte: today,
        lt: tomorrow,
      },
    },
    select: {
      sessionId: true,
    },
  });

  return {
    playersToday: new Set(todayResults.map((r) => r.sessionId)).size,
    gamesToday: todayResults.length,
  };
}

async function getWeekStats() {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const weekResults = await prisma.userGameResult.findMany({
    where: {
      completedAt: {
        gte: startOfWeek,
      },
    },
    select: {
      sessionId: true,
    },
  });

  return {
    playersThisWeek: new Set(weekResults.map((r) => r.sessionId)).size,
    gamesThisWeek: weekResults.length,
  };
}

async function getRollingStats(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await prisma.userGameResult.aggregate({
    where: {
      completedAt: {
        gte: startDate,
      },
    },
    _avg: {
      score: true,
      accuracy: true,
    },
    _count: true,
  });

  return {
    averageScore: formatNumber(stats._avg.score || 0, 2),
    averageAccuracy: formatNumber(stats._avg.accuracy || 0, 2),
    totalGamesWindow: stats._count,
  };
}

async function getDailyBreakdown(days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const results = await prisma.$queryRaw`
    SELECT 
      DATE("completedAt") as date,
      COUNT(DISTINCT "sessionId") as players_count,
      COUNT(*) as games_played,
      AVG(score) as average_score,
      AVG(accuracy) as average_accuracy
    FROM user_game_results
    WHERE "completedAt" >= ${startDate}
    GROUP BY DATE("completedAt")
    ORDER BY date DESC
  `;

  return results.map((row) => {
    const dateValue = row.date instanceof Date ? row.date : new Date(row.date);
    const dateLabel = isNaN(dateValue.getTime())
      ? String(row.date)
      : dateValue.toISOString().split('T')[0];

    return {
      date: dateLabel,
      playersCount: Number(row.players_count || 0),
      gamesPlayed: Number(row.games_played || 0),
      averageScore: formatNumber(row.average_score || 0, 2),
      averageAccuracy: formatNumber(row.average_accuracy || 0, 2),
    };
  });
}

async function getTopPerformers(limit = 5) {
  const performers = await prisma.$queryRaw`
    SELECT
      "sessionId",
      COUNT(*) as games_played,
      AVG(score) as average_score,
      AVG(accuracy) as average_accuracy,
      MAX(score) as best_score,
      MAX("completedAt") as last_played
    FROM user_game_results
    GROUP BY "sessionId"
    HAVING COUNT(*) >= 3
    ORDER BY average_score DESC, average_accuracy DESC
    LIMIT ${limit}
  `;

  return performers.map((row) => ({
    sessionId: row.sessionId,
    gamesPlayed: Number(row.games_played || 0),
    averageScore: formatNumber(row.average_score || 0, 2),
    averageAccuracy: formatNumber(row.average_accuracy || 0, 2),
    bestScore: Number(row.best_score || 0),
    lastPlayed: row.last_played,
  }));
}

async function getPlayerStats() {
  try {
    console.log('📊 Fetching player statistics directly from production database...\n');

    const [totals, today, week, rolling, dailyStats, topPerformers] = await Promise.all([
      getTotals(),
      getTodayStats(),
      getWeekStats(),
      getRollingStats(30),
      getDailyBreakdown(7),
      getTopPerformers(5),
    ]);

    console.log('================ PLAYER STATISTICS SUMMARY ================');
    console.log(`Total Players (All Time): ${totals.totalPlayers}`);
    console.log(`Total Games Played (All Time): ${totals.totalGames}`);
    console.log(`Players Today: ${today.playersToday}`);
    console.log(`Games Today: ${today.gamesToday}`);
    console.log(`Players This Week: ${week.playersThisWeek}`);
    console.log(`Games This Week: ${week.gamesThisWeek}`);
    console.log(`Average Score (30 days): ${rolling.averageScore}`);
    console.log(`Average Accuracy (30 days): ${formatNumber(rolling.averageAccuracy, 2)}%`);
    console.log('\n================ DAILY BREAKDOWN (Last 7 Days) ================');

    if (dailyStats.length === 0) {
      console.log('No data available for the selected range.');
    } else {
      dailyStats.forEach((day) => {
        console.log(
          `${day.date}: ${day.playersCount} players, ${day.gamesPlayed} games, avg score ${day.averageScore}, avg accuracy ${day.averageAccuracy}%`,
        );
      });
    }

    console.log('\n================ TOP PERFORMERS (Min 3 games) ================');
    if (topPerformers.length === 0) {
      console.log('No top performers yet.');
    } else {
      topPerformers.forEach((player, index) => {
        console.log(
          `${index + 1}. Session ${player.sessionId.substring(0, 8)}... | Games: ${
            player.gamesPlayed
          } | Avg Score: ${player.averageScore} | Avg Accuracy: ${player.averageAccuracy}% | Best: ${player.bestScore}`,
        );
      });
    }

    console.log('\n✅ Statistics retrieved successfully!');
  } catch (error) {
    console.error('❌ Error fetching player statistics:', error);
  } finally {
    await prisma.$disconnect();
  }
}

getPlayerStats();
