import React from 'react';
import { useGameState } from './hooks/useGameState';
import StartScreen from './components/screens/StartScreen';
import GameScreen from './components/screens/GameScreen';
import ResultsScreen from './components/screens/ResultsScreen';

function App() {
  const {
    state,
    startGame,
    makeSelection,
    resetGame,
    getAccuracy,
    isLoading,
    checkForNewContent,
    forceRefreshContent,
  } = useGameState();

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
      {renderScreen()}
    </div>
  );
}

export default App;
