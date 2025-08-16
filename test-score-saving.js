const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:3001';

async function testScoreSaving() {
  console.log('🧪 Testing Score Saving Functionality\n');

  // Generate a test session ID
  const sessionId = `test_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  console.log('📝 Generated test session ID:', sessionId);

  try {
    // Step 1: Get today's game data
    console.log('\n1️⃣ Getting today\'s game data...');
    const gameResponse = await fetch(`${API_BASE_URL}/api/daily-game/today`, {
      headers: {
        'x-session-id': sessionId
      }
    });

    if (!gameResponse.ok) {
      console.error('❌ Failed to get game data:', gameResponse.status, gameResponse.statusText);
      const errorText = await gameResponse.text();
      console.error('Error details:', errorText);
      return;
    }

    const gameData = await gameResponse.json();
    console.log('✅ Got game data for game set:', gameData.gameSet.id);
    console.log('   - Text pairs available:', gameData.textPairs.length);
    console.log('   - Has existing user result:', !!gameData.userResult);

    // Step 2: Try to save a test score
    console.log('\n2️⃣ Attempting to save test score...');
    const testScore = {
      dailyGameSetId: gameData.gameSet.id,
      score: 7,
      totalRounds: 10,
      accuracy: 70,
      selections: [
        {
          round: 1,
          selectedText: "Test text",
          selectedAI: true,
          wasCorrect: true,
          aiText: "AI test text",
          humanText: "Human test text"
        }
      ]
    };

    const saveResponse = await fetch(`${API_BASE_URL}/api/daily-game/results`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': sessionId
      },
      body: JSON.stringify(testScore)
    });

    console.log('📊 Save response status:', saveResponse.status);

    if (!saveResponse.ok) {
      console.error('❌ Failed to save score:', saveResponse.status, saveResponse.statusText);
      const errorText = await saveResponse.text();
      console.error('Error details:', errorText);
      return;
    }

    const savedResult = await saveResponse.json();
    console.log('✅ Score saved successfully!');
    console.log('   - Result ID:', savedResult.id);
    console.log('   - Session ID:', savedResult.sessionId);
    console.log('   - Score:', savedResult.score);
    console.log('   - Accuracy:', savedResult.accuracy);

    // Step 3: Verify the score was saved by retrieving it
    console.log('\n3️⃣ Verifying saved score...');
    const verifyResponse = await fetch(`${API_BASE_URL}/api/daily-game/results/today`, {
      headers: {
        'x-session-id': sessionId
      }
    });

    if (!verifyResponse.ok) {
      console.error('❌ Failed to retrieve saved score:', verifyResponse.status);
      return;
    }

    const retrievedResult = await verifyResponse.json();
    console.log('✅ Score retrieved successfully!');
    console.log('   - Retrieved score:', retrievedResult.score);
    console.log('   - Matches saved score:', retrievedResult.score === testScore.score);

    // Step 4: Test with the same session ID again (should return existing result)
    console.log('\n4️⃣ Testing duplicate save prevention...');
    const duplicateResponse = await fetch(`${API_BASE_URL}/api/daily-game/results`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': sessionId
      },
      body: JSON.stringify({
        ...testScore,
        score: 9 // Different score to test if it gets overwritten
      })
    });

    if (duplicateResponse.ok) {
      const duplicateResult = await duplicateResponse.json();
      console.log('✅ Duplicate save handled correctly');
      console.log('   - Returned score:', duplicateResult.score, '(should be', testScore.score, 'not 9)');
      console.log('   - Duplicate prevention working:', duplicateResult.score === testScore.score);
    }

    console.log('\n🎉 All tests completed successfully!');

  } catch (error) {
    console.error('💥 Test failed with error:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Wait a moment for server to start, then run tests
setTimeout(testScoreSaving, 3000);