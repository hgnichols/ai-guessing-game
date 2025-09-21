const { PrismaClient } = require('@prisma/client');

async function getPlayerStats() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔍 Fetching player statistics...\n');

    // Get today's date boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get this week's start (Sunday)
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    // Get last 30 days
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    // Total players and games (all time) - using raw query for efficiency
    const totalGames = await prisma.userGameResult.count();
    const totalPlayersResult = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT "sessionId") as total_players
      FROM user_game_results
    `;
    const totalPlayers = Number(totalPlayersResult[0].total_players);

    // Today's stats
    const todayResults = await prisma.userGameResult.findMany({
      where: {
        completedAt: {
          gte: today,
          lt: tomorrow
        }
      }
    });
    const playersToday = new Set(todayResults.map(r => r.sessionId)).size;
    const gamesToday = todayResults.length;

    // This week's stats
    const weekResults = await prisma.userGameResult.findMany({
      where: {
        completedAt: {
          gte: startOfWeek
        }
      }
    });
    const playersThisWeek = new Set(weekResults.map(r => r.sessionId)).size;
    const gamesThisWeek = weekResults.length;

    // Last 30 days stats using aggregation
    const last30DaysStats = await prisma.userGameResult.aggregate({
      where: {
        completedAt: {
          gte: last30Days
        }
      },
      _avg: {
        score: true,
        accuracy: true
      },
      _count: true
    });
    const averageScore = last30DaysStats._avg.score || 0;
    const averageAccuracy = last30DaysStats._avg.accuracy || 0;
    const gamesLast30Days = last30DaysStats._count;

    // Daily stats for last 7 days
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    
    const dailyStats = await prisma.$queryRaw`
      SELECT
        DATE("completedAt") as date,
        COUNT(DISTINCT "sessionId") as players_count,
        COUNT(*) as games_played,
        AVG(score) as average_score,
        AVG(accuracy) as average_accuracy
      FROM user_game_results
      WHERE "completedAt" >= ${last7Days}
      GROUP BY DATE("completedAt")
      ORDER BY date DESC
    `;

    // Top performers
    const topPerformers = await prisma.$queryRaw`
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
      LIMIT 5
    `;

    // Display results
    console.log('📊 PLAYER STATISTICS SUMMARY');
    console.log('=' .repeat(50));
    console.log(`📈 Total Players (All Time): ${totalPlayers}`);
    console.log(`🎮 Total Games Played: ${totalGames}`);
    console.log(`👥 Players Today: ${playersToday}`);
    console.log(`🎯 Games Played Today: ${gamesToday}`);
    console.log(`📅 Players This Week: ${playersThisWeek}`);
    console.log(`🎲 Games This Week: ${gamesThisWeek}`);
    console.log(`📊 Games Last 30 Days: ${gamesLast30Days}`);
    console.log(`⭐ Average Score (30 days): ${Math.round(averageScore * 100) / 100}`);
    console.log(`🎯 Average Accuracy (30 days): ${Math.round(averageAccuracy * 10000) / 100}%`);
    
    console.log('\n📅 DAILY BREAKDOWN (Last 7 Days)');
    console.log('=' .repeat(50));
    dailyStats.forEach(day => {
      console.log(`${day.date}: ${Number(day.players_count)} players, ${Number(day.games_played)} games, avg score: ${Math.round(day.average_score * 100) / 100}`);
    });

    console.log('\n🏆 TOP PERFORMERS (Min 3 games)');
    console.log('=' .repeat(50));
    topPerformers.forEach((player, index) => {
      console.log(`${index + 1}. Session: ${player.sessionId.substring(0, 8)}... | Games: ${Number(player.games_played)} | Avg Score: ${Math.round(player.average_score * 100) / 100} | Best: ${player.best_score}`);
    });

    console.log('\n✅ Statistics retrieved successfully!');

  } catch (error) {
    console.error('❌ Error fetching player statistics:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
getPlayerStats();