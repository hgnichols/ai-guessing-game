import { useState, useCallback, useEffect } from 'react';
import { GameState, UserSelection, GameData, DailyGameData } from '../types';
import { API_ENDPOINTS } from '../config/api';
import { discordFetch } from '../utils/discordApi';

const initialState: GameState = {
  currentRound: 0,
  score: 0,
  totalRounds: 10,
  gameStarted: false,
  gameFinished: false,
  userSelections: [],
  currentAIText: null,
  currentHumanText: null,
  hasPlayedToday: false,
  sessionId: undefined,
  dailyGameData: undefined,
  gameDate: undefined,
};

// Session management
const getSessionId = (): string => {
  let sessionId = localStorage.getItem('gameSessionId');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('gameSessionId', sessionId);
  }
  return sessionId;
};

// Session storage utilities for game progress persistence
const GAME_PROGRESS_KEY = 'gameProgress';

interface GameProgress {
  currentRound: number;
  score: number;
  totalRounds: number;
  gameStarted: boolean;
  userSelections: UserSelection[];
  currentAIText: any;
  currentHumanText: any;
  dailyGameSetId?: string;
  gameDate?: string;
}

const saveGameProgress = (state: GameState): void => {
  // Only save progress if game is started and not finished
  if (!state.gameStarted || state.gameFinished || state.hasPlayedToday) {
    return;
  }

  const progress: GameProgress = {
    currentRound: state.currentRound,
    score: state.score,
    totalRounds: state.totalRounds,
    gameStarted: state.gameStarted,
    userSelections: state.userSelections,
    currentAIText: state.currentAIText,
    currentHumanText: state.currentHumanText,
    dailyGameSetId: state.dailyGameData?.gameSet.id,
    gameDate: state.gameDate?.toISOString(),
  };

  try {
    localStorage.setItem(GAME_PROGRESS_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('Failed to save game progress to session storage:', error);
  }
};

const loadGameProgress = (): GameProgress | null => {
  try {
    const saved = localStorage.getItem(GAME_PROGRESS_KEY);
    if (!saved) return null;
    
    const progress = JSON.parse(saved) as GameProgress;
    return progress;
  } catch (error) {
    console.warn('Failed to load game progress from session storage:', error);
    return null;
  }
};

const clearGameProgress = (): void => {
  try {
    localStorage.removeItem(GAME_PROGRESS_KEY);
  } catch (error) {
    console.warn('Failed to clear game progress from session storage:', error);
  }
};

export const useGameState = () => {
  const [state, setState] = useState<GameState>(initialState);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize session on mount and restore game progress
  useEffect(() => {
    const sessionId = getSessionId();
    setState(prev => ({ ...prev, sessionId }));
    checkTodayGameStatus(sessionId);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore game progress after daily game data is loaded
  useEffect(() => {
    if (state.dailyGameData && !state.hasPlayedToday && !state.gameStarted) {
      const savedProgress = loadGameProgress();
      
      if (savedProgress &&
          savedProgress.dailyGameSetId === state.dailyGameData.gameSet.id &&
          savedProgress.gameStarted) {
        
        // Validate that the saved progress matches current daily game
        const currentGameDate = state.gameDate?.toISOString();
        const savedGameDate = savedProgress.gameDate;
        
        if (currentGameDate === savedGameDate && savedProgress.currentRound <= savedProgress.totalRounds) {
          // Restore the game state
          setState(prev => ({
            ...prev,
            currentRound: savedProgress.currentRound,
            score: savedProgress.score,
            totalRounds: savedProgress.totalRounds,
            gameStarted: savedProgress.gameStarted,
            userSelections: savedProgress.userSelections || [],
            currentAIText: savedProgress.currentAIText,
            currentHumanText: savedProgress.currentHumanText,
          }));
        }
      }
    }
  }, [state.dailyGameData, state.hasPlayedToday, state.gameStarted, state.gameDate]);

  // Save game progress whenever relevant state changes
  useEffect(() => {
    if (state.gameStarted && !state.gameFinished && !state.hasPlayedToday) {
      saveGameProgress(state);
    }
  }, [state]);

  const checkTodayGameStatus = useCallback(async (sessionId: string) => {
    try {
      setIsLoading(true);
      const response = await discordFetch(API_ENDPOINTS.DAILY_GAME_TODAY, {
        headers: {
          'x-session-id': sessionId
        }
      });

      if (response.ok) {
        const dailyGameData: DailyGameData = await response.json();
        const hasPlayedToday = !!dailyGameData.userResult;
        
        const selections = dailyGameData.userResult?.selections;
        let safeSelections: UserSelection[] = [];
        
        // Handle selections - they might come as a string (JSON) or array
        if (typeof selections === 'string') {
          try {
            safeSelections = JSON.parse(selections);
          } catch (error) {
            console.error('Failed to parse selections JSON:', error);
            safeSelections = [];
          }
        } else if (Array.isArray(selections)) {
          safeSelections = selections;
        }
        
        
        setState(prev => ({
          ...prev,
          dailyGameData,
          hasPlayedToday,
          gameDate: new Date(new Date(dailyGameData.gameSet.date).toDateString()),
          gameFinished: hasPlayedToday,
          // Only set score from userResult if the game is actually completed AND we don't have a current score
          // This prevents overwriting the score during an active game session
          score: hasPlayedToday ? (dailyGameData.userResult?.score || 0) : (prev.score || 0),
          userSelections: hasPlayedToday ? safeSelections : (prev.userSelections || []),
          totalRounds: dailyGameData.textPairs.length,
        }));
      }
    } catch (error) {
      console.error('Error checking today game status:', error);
      
      // If we're in Discord and API calls are blocked, show a helpful message
      if (error instanceof Error && error.message.includes('Discord CSP blocks')) {
        console.warn('🚫 Discord CSP is blocking API calls. The app will work in limited mode.');
        console.warn('📋 To fix this, configure URL mappings in Discord Developer Portal');
        
        // Set a fallback state so the app doesn't break completely
        setState(prev => ({
          ...prev,
          dailyGameData: undefined,
          hasPlayedToday: false,
          gameFinished: false,
        }));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchGameData = useCallback(async (): Promise<GameData | null> => {
    // Legacy method for backward compatibility
    try {
      const response = await discordFetch(API_ENDPOINTS.RANDOM_TEXTS);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      // Check content type before parsing JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const responseText = await response.text();
        console.error('Non-JSON response received:', {
          contentType,
          responsePreview: responseText.substring(0, 200)
        });
        throw new Error(`Expected JSON response, got ${contentType || 'unknown content type'}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching game data:', {
        error: error,
        message: error instanceof Error ? error.message : String(error),
        endpoint: API_ENDPOINTS.RANDOM_TEXTS
      });
      
      // Handle specific error types
      if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
        console.warn('🚫 Received HTML instead of JSON - Discord proxy URL mapping may not be configured');
        console.warn('📋 This usually means the Discord proxy is returning a 404 or error page');
      } else if (error instanceof Error && error.message.includes('Discord CSP blocks')) {
        console.warn('🚫 Discord CSP is blocking direct API calls');
      } else if (error instanceof Error && error.message.includes('Discord proxy returned')) {
        console.warn('🚫 Discord proxy URL is not properly configured');
      }
      
      // Always provide fallback data in Discord environment
      console.warn('🔄 Using fallback game data due to API issues');
      return {
        aiText: {
          id: "discord-fallback-ai",
          content: "Unable to load fresh content. This could be due to Discord's security restrictions or proxy configuration issues. Please check the console for more details.",
          isAI: true
        },
        humanText: {
          id: "discord-fallback-human",
          content: "This is fallback content. The app is running in limited mode. To fix this, configure URL mappings in the Discord Developer Portal or check your API server status.",
          isAI: false
        },
        totalAITexts: 1,
        totalHumanTexts: 1
      };
    }
  }, []);

  const startDailyGame = useCallback(async () => {
    if (!state.sessionId || !state.dailyGameData || state.hasPlayedToday) {
      return;
    }

    setIsLoading(true);
    
    try {
      const firstPair = state.dailyGameData.textPairs[0];
      
      setState(prev => ({
        ...prev,
        currentRound: 1,
        score: 0,
        totalRounds: state.dailyGameData!.textPairs.length,
        gameStarted: true,
        gameFinished: false,
        userSelections: [],
        currentAIText: firstPair.aiText,
        currentHumanText: firstPair.humanText,
      }));
    } catch (error) {
      console.error('Error starting daily game:', error);
    } finally {
      setIsLoading(false);
    }
  }, [state.sessionId, state.dailyGameData, state.hasPlayedToday]);

  const startGame = useCallback(async () => {
    // Check if we should start daily game or legacy game
    if (state.dailyGameData && !state.hasPlayedToday) {
      return startDailyGame();
    }

    // Legacy game logic
    setIsLoading(true);
    const gameData = await fetchGameData();
    
    if (!gameData || !gameData.aiText || !gameData.humanText) {
      setIsLoading(false);
      return;
    }

    setState(prev => ({
      ...prev,
      currentRound: 1,
      score: 0,
      totalRounds: 10,
      gameStarted: true,
      gameFinished: false,
      userSelections: [],
      currentAIText: gameData.aiText,
      currentHumanText: gameData.humanText,
      hasPlayedToday: false,
    }));
    setIsLoading(false);
  }, [state.dailyGameData, state.hasPlayedToday, startDailyGame, fetchGameData]);

  const makeSelection = useCallback(async (selectedText: string, isAI: boolean) => {
    if (!state.currentAIText || !state.currentHumanText) return;

    // The game asks "Which text was written by AI?"
    // So a correct answer is when the user selects the AI text (isAI = true and selectedText is AI content)
    const wasCorrect = isAI && selectedText === state.currentAIText.content;

    const newSelection: UserSelection = {
      round: state.currentRound,
      selectedText,
      selectedAI: isAI,
      wasCorrect,
      aiText: state.currentAIText.content,
      humanText: state.currentHumanText.content,
    };

    const newScore = wasCorrect ? state.score + 1 : state.score;
    const isLastRound = state.currentRound >= state.totalRounds;
    const currentSelections = Array.isArray(state.userSelections) ? state.userSelections : [];
    const newSelections = [...currentSelections, newSelection];

    setState(prev => ({
      ...prev,
      score: newScore,
      userSelections: newSelections,
      gameFinished: isLastRound,
    }));

    // If this is the last round and we're playing daily game, save results
    if (isLastRound && state.dailyGameData && state.sessionId) {
      try {
        const accuracy = Math.round((newScore / state.totalRounds) * 100);
        
        await discordFetch(API_ENDPOINTS.DAILY_GAME_RESULTS, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-id': state.sessionId
          },
          body: JSON.stringify({
            dailyGameSetId: state.dailyGameData.gameSet.id,
            score: newScore,
            totalRounds: state.totalRounds,
            accuracy,
            selections: newSelections
          })
        });

        // Clear saved progress when game is completed
        clearGameProgress();
        setState(prev => ({ ...prev, hasPlayedToday: true }));
      } catch (error) {
        console.error('Error saving game result:', error);
      }
      return;
    }

    // If not the last round, get next pair
    if (!isLastRound && state.dailyGameData) {
      const nextPair = state.dailyGameData.textPairs[state.currentRound]; // currentRound is 0-indexed for next pair
      
      setState(prev => ({
        ...prev,
        currentRound: prev.currentRound + 1,
        currentAIText: nextPair.aiText,
        currentHumanText: nextPair.humanText,
      }));
    } else if (!isLastRound) {
      // Legacy game - fetch new texts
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
  }, [state.currentRound, state.totalRounds, state.currentAIText, state.currentHumanText, 
      state.score, state.userSelections, state.dailyGameData, state.sessionId, fetchGameData]);

  const resetGame = useCallback(() => {
    // Only allow reset for non-daily games
    setState(prev => {
      if (prev.dailyGameData && prev.hasPlayedToday) {
        // Don't reset if it's a daily game that's already been played
        return prev;
      }
      
      // Clear saved progress when resetting
      clearGameProgress();
      
      return {
        ...initialState,
        sessionId: prev.sessionId,
        dailyGameData: prev.dailyGameData,
        hasPlayedToday: prev.hasPlayedToday,
        gameDate: prev.gameDate,
      };
    });
  }, []);

  const getAccuracy = useCallback(() => {
    // Defensive check to ensure userSelections is an array
    if (!Array.isArray(state.userSelections)) {
      console.warn('userSelections is not an array:', state.userSelections);
      return 0;
    }
    if (state.userSelections.length === 0) return 0;
    
    const correctSelections = state.userSelections.filter(selection => selection.wasCorrect).length;
    return Math.round((correctSelections / state.userSelections.length) * 100);
  }, [state.userSelections]);

  const checkForNewContent = useCallback(async () => {
    if (!state.sessionId) return false;
    
    setIsLoading(true);
    try {
      const response = await discordFetch(API_ENDPOINTS.DAILY_GAME_NEW_CONTENT, {
        headers: {
          'x-session-id': state.sessionId
        }
      });
      
      if (response.ok) {
        const { hasNewContent } = await response.json();
        if (hasNewContent) {
          // Refresh today's game data and reset game state
          await checkTodayGameStatus(state.sessionId);
          // Clear any saved progress since there's new content
          clearGameProgress();
        }
        return hasNewContent;
      }
    } catch (error) {
      console.error('Error checking for new content:', error);
    } finally {
      setIsLoading(false);
    }
    
    return false;
  }, [state.sessionId, checkTodayGameStatus]);

  const forceRefreshContent = useCallback(async () => {
    if (!state.sessionId) return false;
    
    setIsLoading(true);
    try {
      // First check if there's actually new content available
      const response = await discordFetch(API_ENDPOINTS.DAILY_GAME_NEW_CONTENT, {
        headers: {
          'x-session-id': state.sessionId
        }
      });
      
      if (response.ok) {
        const { hasNewContent } = await response.json();
        
        if (hasNewContent) {
          // There's new content, refresh and reset the game
          await checkTodayGameStatus(state.sessionId);
          clearGameProgress();
          setState(prev => ({
            ...initialState,
            sessionId: prev.sessionId,
            dailyGameData: prev.dailyGameData,
            gameDate: prev.gameDate,
            hasPlayedToday: false, // Reset this to allow new game
          }));
          return true;
        } else {
          // No new content available
          return false;
        }
      } else {
        // Error checking for new content
        return false;
      }
    } catch (error) {
      console.error('Error checking for new content:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [state.sessionId, checkTodayGameStatus]);

  return {
    state,
    startGame,
    makeSelection,
    resetGame,
    getAccuracy,
    isLoading,
    checkForNewContent,
    forceRefreshContent,
    startDailyGame,
  };
};