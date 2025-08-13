import { useState, useCallback } from 'react';
import { GameState, UserSelection, TextPair } from '../types';
import { textPairs } from '../data/textPairs';

export const useGameState = () => {
  const [state, setState] = useState<GameState>({
    currentPairIndex: 0,
    score: 0,
    totalPairs: textPairs.length,
    gameStarted: false,
    gameFinished: false,
    userSelections: [],
  });

  // Shuffle the text pairs when the game starts
  const [shuffledPairs, setShuffledPairs] = useState<TextPair[]>([]);

  // Shuffle the array using Fisher-Yates algorithm
  const shuffleArray = useCallback((array: TextPair[]): TextPair[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  }, []);

  // Start the game
  const startGame = useCallback(() => {
    const shuffled = shuffleArray(textPairs);
    setShuffledPairs(shuffled);
    setState({
      currentPairIndex: 0,
      score: 0,
      totalPairs: shuffled.length,
      gameStarted: true,
      gameFinished: false,
      userSelections: [],
    });
  }, [shuffleArray]);

  // Make a guess
  const makeGuess = useCallback((selectedAI: boolean): boolean => {
    if (state.gameFinished || !state.gameStarted) return false;

    const currentPair = shuffledPairs[state.currentPairIndex];
    // In a real implementation, we'd compare with the actual value
    // Here we're just assuming the first text is always AI for simplicity
    const isCorrect = selectedAI === true;
    
    setState(prev => {
      const newScore = isCorrect ? prev.score + 1 : prev.score;
      const newSelections: UserSelection[] = [
        ...prev.userSelections,
        {
          pairId: currentPair.id,
          selectedAI,
          wasCorrect: isCorrect,
        },
      ];
      
      const isLastPair = prev.currentPairIndex === prev.totalPairs - 1;
      
      return {
        ...prev,
        score: newScore,
        userSelections: newSelections,
        currentPairIndex: isLastPair ? prev.currentPairIndex : prev.currentPairIndex + 1,
        gameFinished: isLastPair,
      };
    });
    
    return isCorrect;
  }, [state.currentPairIndex, state.gameFinished, state.gameStarted, shuffledPairs]);

  // Reset the game
  const resetGame = useCallback(() => {
    setState({
      currentPairIndex: 0,
      score: 0,
      totalPairs: textPairs.length,
      gameStarted: false,
      gameFinished: false,
      userSelections: [],
    });
    setShuffledPairs([]);
  }, []);

  // Get the current accuracy percentage
  const getAccuracy = useCallback((): number => {
    if (state.userSelections.length === 0) return 0;
    const correctSelections = state.userSelections.filter(selection => selection.wasCorrect).length;
    return Math.round((correctSelections / state.userSelections.length) * 100);
  }, [state.userSelections]);

  // Finish the game
  const finishGame = () => {
    setState(prev => ({ ...prev, gameFinished: true }));
  };

  const currentPair = shuffledPairs[state.currentPairIndex];

  return {
    state,
    startGame,
    makeGuess,
    resetGame,
    currentPair,
    finishGame,
  };
};