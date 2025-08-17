import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useGameState } from './hooks/useGameState';
import { useDiscordIntegration } from './hooks/useDiscordIntegration';
import StartScreen from './components/screens/StartScreen';
import GameScreen from './components/screens/GameScreen';
import ResultsScreen from './components/screens/ResultsScreen';
import TermsOfService from './components/screens/TermsOfService';
import PrivacyPolicy from './components/screens/PrivacyPolicy';

function GameApp() {
  const {
    state,
    startGame,
    makeSelection,
    resetGame,
    getAccuracy,
    isLoading,
    forceRefreshContent,
  } = useGameState();

  // Discord integration (only active when running in Discord)
  const discord = useDiscordIntegration();

  // Update Discord activity based on game state
  useEffect(() => {
    if (!discord.isDiscordEnvironment) return;

    const updateActivity = async () => {
      if (state.gameStarted && !state.gameFinished) {
        // Game in progress
        await discord.updateActivity({
          details: `Playing AI vs Human Game`,
          state: `Round ${state.currentRound}/${state.totalRounds} • Score: ${state.score}`,
          largeImageKey: 'game-logo',
          largeImageText: 'AI Guessing Game',
          smallImageKey: 'playing',
          smallImageText: 'In Game',
        });
      } else if (state.gameFinished) {
        // Game completed
        const accuracy = getAccuracy();
        await discord.updateActivity({
          details: `Completed AI vs Human Game`,
          state: `Score: ${state.score}/${state.totalRounds} (${accuracy}% accuracy)`,
          largeImageKey: 'game-logo',
          largeImageText: 'AI Guessing Game',
          smallImageKey: 'completed',
          smallImageText: 'Game Complete',
        });
      } else {
        // Waiting to start
        await discord.updateActivity({
          details: `AI vs Human Guessing Game`,
          state: `Ready to play`,
          largeImageKey: 'game-logo',
          largeImageText: 'AI Guessing Game',
          smallImageKey: 'waiting',
          smallImageText: 'Ready to Play',
        });
      }
    };

    updateActivity().catch((error) => {
      // Properly serialize the error for Discord's logging system
      const errorDetails = {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        gameState: {
          gameStarted: state.gameStarted,
          gameFinished: state.gameFinished,
          currentRound: state.currentRound,
          totalRounds: state.totalRounds,
          score: state.score
        },
        discordState: {
          isDiscordEnvironment: discord.isDiscordEnvironment,
          isDiscordReady: discord.isDiscordReady,
          hasUser: !!discord.discordUser,
          userDisplayName: discord.userDisplayName,
          sessionId: discord.sessionId
        }
      };
      
      console.error('Failed to update Discord activity in App:', errorDetails);
      console.error('Raw error object:', error);
    });
  }, [state.gameStarted, state.gameFinished, state.currentRound, state.totalRounds, state.score, discord, getAccuracy]);

  // Render the appropriate screen based on game state
  const renderScreen = () => {
    // If user has already played today, show results screen
    if (state.hasPlayedToday && state.gameFinished) {
      return (
        <ResultsScreen
          score={state.score}
          totalRounds={state.totalRounds}
          userSelections={state.userSelections}
          accuracy={getAccuracy()}
          onPlayAgain={null} // No play again for daily games
          hasPlayedToday={true}
          gameDate={state.gameDate}
          onCheckNewContent={forceRefreshContent}
        />
      );
    }
    
    // If game hasn't started and daily game data is available, show start screen
    if (!state.gameStarted && state.dailyGameData && !state.hasPlayedToday) {
      return (
        <StartScreen
          onStart={startGame}
          isLoading={isLoading}
          isDailyGame={true}
          gameDate={state.gameDate}
        />
      );
    }
    
    // If no daily game data available, show loading or fallback to legacy game
    if (!state.gameStarted && !state.dailyGameData) {
      return (
        <StartScreen
          onStart={startGame}
          isLoading={isLoading}
          isDailyGame={false}
        />
      );
    }
    
    // If game is finished but not a daily game, show results with play again
    if (state.gameFinished && !state.dailyGameData) {
      return (
        <ResultsScreen
          score={state.score}
          totalRounds={state.totalRounds}
          userSelections={state.userSelections}
          accuracy={getAccuracy()}
          onPlayAgain={resetGame}
          hasPlayedToday={false}
        />
      );
    }
    
    // Otherwise, show game screen
    return (
      <GameScreen
        aiText={state.currentAIText}
        humanText={state.currentHumanText}
        currentRound={state.currentRound}
        totalRounds={state.totalRounds}
        score={state.score}
        onMakeSelection={makeSelection}
        isLoading={isLoading}
        isDailyGame={!!state.dailyGameData}
      />
    );
  };

  return (
    <div className="App">
      {/* Show Discord user info if available */}
      {discord.isDiscordEnvironment && discord.discordUser && (
        <div className="discord-header bg-indigo-600 text-white px-4 py-2 text-sm">
          🎮 Playing as {discord.userDisplayName} in Discord
        </div>
      )}
      {renderScreen()}
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<GameApp />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      </Routes>
    </Router>
  );
}

export default App;
