const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testDailyAverageScore() {
  try {
    console.log('🧪 Testing Daily Average Score functionality...\n');

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    console.log('📅 Testing for date:', today.toISOString().split('T')[0]);

    // Find today's game set
    const gameSet = await prisma.dailyGameSet.findFirst({
      where: { date: today },
    });

    if (!gameSet) {
      console.log('❌ No game set found for today');
      return;
    }

    console.log('🎮 Found game set:', gameSet.id);

    // Check current user results
    const currentResults = await prisma.userGameResult.findMany({
      where: { dailyGameSetId: gameSet.id },
      select: { score: true, sessionId: true },
    });

    console.log('📊 Current user results:', currentResults.length);
    console.log('Current scores:', currentResults.map(r => r.score));

    if (currentResults.length > 0) {
      const currentAverage = currentResults.reduce((sum, r) => sum + r.score, 0) / currentResults.length;
      console.log('📈 Current average:', currentAverage.toFixed(2));
    }

    // Create multiple test game results with different scores
    const testScores = [8, 5, 7, 9, 4, 6, 10, 3, 8, 7];
    console.log('\n🔧 Adding test game results with scores:', testScores);

    for (let i = 0; i < testScores.length; i++) {
      const testSessionId = `test_session_${Date.now()}_${i}`;
      const score = testScores[i];

      try {
        await prisma.userGameResult.create({
          data: {
            sessionId: testSessionId,
            dailyGameSetId: gameSet.id,
            score: score,
            totalRounds: 10,
            accuracy: (score / 10) * 100,
            selections: JSON.stringify([]), // Empty selections for test
          },
        });
        console.log(`✅ Created result: Session ${testSessionId}, Score ${score}`);
      } catch (error) {
        console.log(`❌ Failed to create result for session ${testSessionId}:`, error.message);
      }
    }

    // Check updated results
    console.log('\n📊 Checking updated results...');
    const updatedResults = await prisma.userGameResult.findMany({
      where: { dailyGameSetId: gameSet.id },
      select: { score: true, sessionId: true },
    });

    console.log('Total user results:', updatedResults.length);
    console.log('All scores:', updatedResults.map(r => r.score));

    if (updatedResults.length > 0) {
      const totalScore = updatedResults.reduce((sum, r) => sum + r.score, 0);
      const newAverage = totalScore / updatedResults.length;
      console.log('📈 New average:', newAverage.toFixed(2));
      console.log('Total score:', totalScore, 'Count:', updatedResults.length);
    }

    // Test the API endpoint
    console.log('\n🌐 Testing API endpoint...');
    const fetch = (await import('node-fetch')).default;
    
    try {
      const response = await fetch('http://localhost:3001/api/daily-game/average-score/today');
      if (response.ok) {
        const data = await response.json();
        console.log('✅ API Response:', data);
      } else {
        console.log('❌ API Error:', response.status, response.statusText);
      }
    } catch (error) {
      console.log('❌ API Request failed:', error.message);
    }

    console.log('\n🧹 Cleaning up test data...');
    // Clean up test sessions (keep original data)
    const deleteResult = await prisma.userGameResult.deleteMany({
      where: {
        sessionId: {
          startsWith: 'test_session_'
        }
      }
    });
    console.log(`🗑️ Deleted ${deleteResult.count} test records`);

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testDailyAverageScore();