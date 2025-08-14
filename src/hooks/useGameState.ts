import { useState, useCallback } from 'react';
import { GameState, UserSelection, GameData } from '../types';
import { API_ENDPOINTS } from '../config/api';

const initialState: GameState = {
  currentRound: 0,
  score: 0,
  totalRounds: 10,
  gameStarted: false,
  gameFinished: false,
  userSelections: [],
  currentAIText: null,
  currentHumanText: null,
};

export const useGameState = () => {
  const [state, setState] = useState<GameState>(initialState);
  const [isLoading, setIsLoading] = useState(false);

  const fetchGameData = useCallback(async (): Promise<GameData | null> => {
    try {
      console.log('🚀 Fetching game data from:', API_ENDPOINTS.RANDOM_TEXTS);
      const response = await fetch(API_ENDPOINTS.RANDOM_TEXTS);
      if (!response.ok) {
        throw new Error('Failed to fetch game data');
      }
      return await response.json();
    } catch (error) {
      console.error('❌ Error fetching game data from:', API_ENDPOINTS.RANDOM_TEXTS);
      console.error('Error details:', error);
      return null;
    }
  }, []);

  const startGame = useCallback(async () => {
    setIsLoading(true);
    const gameData = await fetchGameData();
    
    if (!gameData || !gameData.aiText || !gameData.humanText) {
      console.error('Failed to load game data');
      setIsLoading(false);
      return;
    }

    setState({
      currentRound: 1,
      score: 0,
      totalRounds: 10,
      gameStarted: true,
      gameFinished: false,
      userSelections: [],
      currentAIText: gameData.aiText,
      currentHumanText: gameData.humanText,
    });
    setIsLoading(false);
  }, [fetchGameData]);

  const makeSelection = useCallback(async (selectedText: string, isAI: boolean) => {
    if (!state.currentAIText || !state.currentHumanText) return;

    const wasCorrect = (selectedText === state.currentAIText.content && isAI) || 
                      (selectedText === state.currentHumanText.content && !isAI);

    const newSelection: UserSelection = {
      round: state.currentRound,
      selectedText,
      selectedAI: isAI,
      wasCorrect,
      aiText: state.currentAIText.content,
      humanText: state.currentHumanText.content,
    };

    setState(prev => {
      const newScore = wasCorrect ? prev.score + 1 : prev.score;
      const isLastRound = prev.currentRound >= prev.totalRounds;
      
      return {
        ...prev,
        score: newScore,
        userSelections: [...prev.userSelections, newSelection],
        gameFinished: isLastRound,
      };
    });

    // If not the last round, fetch new texts for the next round
    if (state.currentRound < state.totalRounds) {
      setIsLoading(true);
      const gameData = await fetchGameData();
      
      if (gameData && gameData.aiText && gameData.humanText) {
        setState(prev => ({
          ...prev,
          currentRound: prev.currentRound + 1,
          currentAIText: gameData.aiText,
          currentHumanText: gameData.humanText,
        }));
      }
      setIsLoading(false);
    }
  }, [state.currentRound, state.totalRounds, state.currentAIText, state.currentHumanText, fetchGameData]);

  const resetGame = useCallback(() => {
    setState(initialState);
  }, []);

  const getAccuracy = useCallback(() => {
    if (state.userSelections.length === 0) return 0;
    const correctSelections = state.userSelections.filter(selection => selection.wasCorrect).length;
    return Math.round((correctSelections / state.userSelections.length) * 100);
  }, [state.userSelections]);

  return {
    state,
    startGame,
    makeSelection,
    resetGame,
    getAccuracy,
    isLoading,
  };
};