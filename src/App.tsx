import React from 'react';
import { useGameState } from './hooks/useGameState';
import StartScreen from './components/screens/StartScreen';
import GameScreen from './components/screens/GameScreen';
import ResultsScreen from './components/screens/ResultsScreen';

function App() {
  const {
    state,
    startGame,
    makeGuess,
    resetGame,
    currentPair,
  } = useGameState();

  // Render the appropriate screen based on game state
  const renderScreen = () => {
    // If game hasn't started, show start screen
    if (!state.gameStarted) {
      return <StartScreen onStart={startGame} />;
    }
    
    // If game is finished, show results screen
    if (state.gameFinished) {
      return (
        <ResultsScreen
          score={state.score}
          totalPairs={state.totalPairs}
          userSelections={state.userSelections}
          onPlayAgain={resetGame}
        />
      );
    }
    
    // Otherwise, show game screen
    return (
      <GameScreen
        currentPair={currentPair}
        currentIndex={state.currentPairIndex}
        totalPairs={state.totalPairs}
        score={state.score}
        onMakeGuess={makeGuess}
        onFinish={() => {
          // This will be called when the last question is answered
          // The game state will already be set to finished by makeGuess
        }}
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
