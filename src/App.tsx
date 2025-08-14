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
  } = useGameState();

  // Render the appropriate screen based on game state
  const renderScreen = () => {
    // If game hasn't started, show start screen
    if (!state.gameStarted) {
      return <StartScreen onStart={startGame} isLoading={isLoading} />;
    }
    
    // If game is finished, show results screen
    if (state.gameFinished) {
      return (
        <ResultsScreen
          score={state.score}
          totalRounds={state.totalRounds}
          userSelections={state.userSelections}
          accuracy={getAccuracy()}
          onPlayAgain={resetGame}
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
