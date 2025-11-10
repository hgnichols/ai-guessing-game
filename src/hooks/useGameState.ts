import { useState, useCallback, useEffect } from 'react';
import { GameState, UserSelection, GameData, DailyGameData, GameConfig } from '../types';
import { API_ENDPOINTS } from '../config/api';
import { discordFetch } from '../utils/discordApi';
import { generateSessionId } from '../utils/discordUtils';

const initialState: GameState = {
  currentRound: 0,
  score: 0,
  totalRounds: 0, // Will be set when dailyGameData loads
  gameStarted: false,
  gameFinished: false,
  userSelections: [],
  currentAIText: null,
  currentHumanText: null,
  hasPlayedToday: false,
  sessionId: undefined,
  dailyGameData: undefined,
  gameDate: undefined,
  requiredCorrectAnswers: 8, // Default value, will be updated from config
  hasOldGame: false,
  oldGameDate: undefined,
  currentlyPlayingGameSetId: undefined, // Track which game set the user is actually playing
  currentlyPlayingGameData: undefined, // Store the game data for the game currently being played
  showChallengeCompletedPopup: false,
  challengeCompletedAndContinuing: false,
  nextGameAvailableAt: undefined,
  releaseScheduleLabel: undefined,
  releaseScheduleTimeZone: undefined,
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
  if (!state.gameStarted || state.gameFinished) {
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
    dailyGameSetId: state.currentlyPlayingGameSetId || state.dailyGameData?.gameSet.id,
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

const clearGameProgress = (forceClean: boolean = false): void => {
  // Only clear if game was started or if explicitly forced (for cleanup after game completion)
  if (!forceClean) {
    return;
  }
  
  try {
    localStorage.removeItem(GAME_PROGRESS_KEY);
  } catch (error) {
    console.warn('Failed to clear game progress from session storage:', error);
  }
};

export const useGameState = () => {
  const [state, setState] = useState<GameState>(initialState);
  const [isLoading, setIsLoading] = useState(false);
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);

  // Initialize session on mount and restore game progress
  useEffect(() => {
    const sessionId = generateSessionId();
    setState(prev => ({ ...prev, sessionId }));
    checkTodayGameStatus(sessionId, true); // Mark as initial load
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore game progress after daily game data is loaded
  useEffect(() => {
    if (state.dailyGameData && !state.hasPlayedToday && !state.gameStarted) {
      const savedProgress = loadGameProgress();
      
      if (savedProgress && savedProgress.gameStarted) {
        // Validate that the saved progress matches current daily game
        const currentGameDate = state.gameDate?.toISOString();
        const savedGameDate = savedProgress.gameDate;
        const currentGameSetId = state.dailyGameData.gameSet.id;
        const savedGameSetId = savedProgress.dailyGameSetId;
        
        // Check if this is the same game set and date
        if (currentGameSetId === savedGameSetId && currentGameDate === savedGameDate && savedProgress.currentRound <= savedProgress.totalRounds) {
          // Same game set - restore progress
          const currentTotalRounds = state.dailyGameData.textPairs.length;
          const currentRequiredCorrectAnswers = state.dailyGameData.gameSet.challengeTargetScore;
          
          // If saved progress is beyond current game's max rounds, clear it
          if (savedProgress.currentRound > currentTotalRounds) {
            console.log('Clearing outdated saved progress - current round exceeds new max rounds');
            clearGameProgress(true);
            return;
          }
          
          setState(prev => ({
            ...prev,
            currentRound: savedProgress.currentRound,
            score: savedProgress.score,
            totalRounds: currentTotalRounds, // Use current database values
            gameStarted: savedProgress.gameStarted,
            requiredCorrectAnswers: currentRequiredCorrectAnswers, // Use value from daily game set
            userSelections: savedProgress.userSelections || [],
            currentAIText: savedProgress.currentAIText,
            currentHumanText: savedProgress.currentHumanText,
            currentlyPlayingGameSetId: savedProgress.dailyGameSetId, // Track which game set we're playing
            currentlyPlayingGameData: state.dailyGameData, // Use current game data since it's the same game
          }));
        } else if (savedGameSetId !== currentGameSetId || savedGameDate !== currentGameDate) {
          // Different game set or date - show old game banner but allow continuing the old game
          console.log('Detected old game from different date/set:', {
            savedGameDate,
            currentGameDate,
            savedGameSetId,
            currentGameSetId
          });
          
          // Still restore the old game progress so user can continue if they want
          // For old games, we need to fetch the old game data, but for now we'll work with what we have
          setState(prev => ({
            ...prev,
            currentRound: savedProgress.currentRound,
            score: savedProgress.score,
            totalRounds: savedProgress.totalRounds, // Use saved values for old game
            gameStarted: savedProgress.gameStarted,
            requiredCorrectAnswers: prev.requiredCorrectAnswers, // Keep current required answers
            userSelections: savedProgress.userSelections || [],
            currentAIText: savedProgress.currentAIText,
            currentHumanText: savedProgress.currentHumanText,
            hasOldGame: true,
            oldGameDate: savedGameDate ? new Date(savedGameDate) : undefined,
            currentlyPlayingGameSetId: savedProgress.dailyGameSetId, // Track which game set we're playing
            currentlyPlayingGameData: undefined, // We don't have the old game data, will need to handle this
          }));
        }
      }
    }
  }, [state.dailyGameData, state.hasPlayedToday, state.gameStarted, state.gameDate]);

  // Save game progress whenever relevant state changes
  useEffect(() => {
    if (state.gameStarted && !state.gameFinished) {
      saveGameProgress(state);
    }
  }, [state]);

  // Check if user has played today - but don't write to localStorage until game starts
  useEffect(() => {
    const today = new Date().toDateString();
    const lastPlayedDate = localStorage.getItem('lastPlayDate');
    
    if (lastPlayedDate === today) {
      setState(prev => ({ ...prev, hasPlayedToday: true }));
    }
  }, []);

  const checkTodayGameStatus = useCallback(async (sessionId: string, isInitialLoad: boolean = false) => {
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
        
        const releaseScheduleLabel = dailyGameData.releaseSchedule?.displayLabel;
        const releaseScheduleTimeZone = dailyGameData.releaseSchedule?.timeZone;
        
        const nextGameAvailableAt = computeNextGameAvailableAt(
          dailyGameData.nextReleaseAt,
          dailyGameData.gameSet?.date
        );

        setState(prev => {
          // Update with current database values
          const updatedTotalRounds = dailyGameData.textPairs.length;
          const updatedRequiredCorrectAnswers = dailyGameData.gameSet.challengeTargetScore;
          
          // Check if this is a different game set than what the user was playing
          const currentGameSetId = dailyGameData.gameSet.id;
          const wasPlayingDifferentGameSet = prev.currentlyPlayingGameSetId && prev.currentlyPlayingGameSetId !== currentGameSetId;
          
          // If user finished a game on a different game set and the current game hasn't been played, reset to allow new game
          // Only do this on initial page load, not after completing a game
          const shouldResetForNewGame = isInitialLoad && prev.gameFinished && wasPlayingDifferentGameSet && !hasPlayedToday;
          
          if (shouldResetForNewGame) {
            console.log('User completed old game, new game set available, resetting to allow new game');
            return {
              ...initialState,
              sessionId: prev.sessionId,
              dailyGameData,
              gameDate: new Date(new Date(dailyGameData.gameSet.date).toDateString()),
              hasPlayedToday: false, // Reset to allow new game
              requiredCorrectAnswers: updatedRequiredCorrectAnswers,
              totalRounds: updatedTotalRounds,
              nextGameAvailableAt,
              releaseScheduleLabel: releaseScheduleLabel || prev.releaseScheduleLabel,
              releaseScheduleTimeZone: releaseScheduleTimeZone || prev.releaseScheduleTimeZone,
            };
          }
          
          // If a game is currently in progress, don't update the dailyGameData as it might break the game
          if (prev.gameStarted && !prev.gameFinished) {
            console.log('Game in progress, not updating daily game data to prevent disruption');
            return {
              ...prev,
              // Only update hasPlayedToday and gameFinished status, keep everything else the same
              hasPlayedToday,
              gameFinished: hasPlayedToday,
              nextGameAvailableAt: nextGameAvailableAt || prev.nextGameAvailableAt,
              releaseScheduleLabel: releaseScheduleLabel || prev.releaseScheduleLabel,
              releaseScheduleTimeZone: releaseScheduleTimeZone || prev.releaseScheduleTimeZone,
            };
          }
          
          return {
            ...prev,
            dailyGameData,
            hasPlayedToday,
            gameDate: new Date(new Date(dailyGameData.gameSet.date).toDateString()),
            gameFinished: hasPlayedToday,
            requiredCorrectAnswers: updatedRequiredCorrectAnswers,
            // Only set score from userResult if the game is actually completed AND we don't have a current score
            // This prevents overwriting the score during an active game session
            score: hasPlayedToday ? (dailyGameData.userResult?.score || 0) : (prev.score || 0),
            userSelections: hasPlayedToday ? safeSelections : (prev.userSelections || []),
            // Update totalRounds with current database values
            totalRounds: updatedTotalRounds,
            nextGameAvailableAt,
            releaseScheduleLabel: releaseScheduleLabel || prev.releaseScheduleLabel,
            releaseScheduleTimeZone: releaseScheduleTimeZone || prev.releaseScheduleTimeZone,
          };
        });
      }
    } catch (error) {
      console.error('Error checking today game status:', error);
      
      // Log detailed error information without masking the error
      console.error('Failed to check today game status - no fallback provided');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch specific game set data by ID
  const fetchGameSetData = useCallback(async (gameSetId: string): Promise<DailyGameData | null> => {
    if (!state.sessionId) return null;
    
    try {
      const response = await discordFetch(`${API_ENDPOINTS.DAILY_GAME_TODAY}?gameSetId=${gameSetId}`, {
        headers: {
          'x-session-id': state.sessionId
        }
      });
      
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Error fetching specific game set data:', error);
    }
    
    return null;
  }, [state.sessionId]);

  // Fetch game configuration from the server (kept for contentPairCount only)
  const fetchGameConfig = useCallback(async (): Promise<GameConfig | null> => {
    try {
      const response = await discordFetch(API_ENDPOINTS.GAME_CONFIG);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const serverConfig = await response.json();
      // Map server response to frontend interface
      const config: GameConfig = {
        contentPairCount: serverConfig.contentPairCount,
        requiredCorrectAnswers: serverConfig.challengeTargetScore // This is now only used as fallback
      };
      setGameConfig(config);
      return config;
    } catch (error) {
      console.error('Error fetching game config:', error);
      // Return default config if fetch fails
      const defaultConfig: GameConfig = {
        contentPairCount: 12,
        requiredCorrectAnswers: 8 // This is now only used as fallback
      };
      setGameConfig(defaultConfig);
      return defaultConfig;
    }
  }, []);

  // Load game config on mount
  useEffect(() => {
    fetchGameConfig();
  }, [fetchGameConfig]);

  // Update requiredCorrectAnswers when dailyGameData changes
  useEffect(() => {
    if (state.dailyGameData) {
      setState(prev => ({
        ...prev,
        requiredCorrectAnswers: state.dailyGameData!.gameSet.challengeTargetScore
      }));
    }
  }, [state.dailyGameData]);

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
      
      // Handle specific error types with detailed logging
      if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
        console.warn('🚫 Received HTML instead of JSON - Discord proxy URL mapping may not be configured');
        console.warn('📋 This usually means the Discord proxy is returning a 404 or error page');
      } else if (error instanceof Error && error.message.includes('Discord CSP blocks')) {
        console.warn('🚫 Discord CSP is blocking direct API calls');
      } else if (error instanceof Error && error.message.includes('Discord proxy returned')) {
        console.warn('🚫 Discord proxy URL is not properly configured');
      }
      
      return null;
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
        currentlyPlayingGameSetId: state.dailyGameData!.gameSet.id, // Track which game set we're playing
        currentlyPlayingGameData: state.dailyGameData, // Store the game data we're playing
      }));
    } catch (error) {
      console.error('Error starting daily game:', error);
    } finally {
      setIsLoading(false);
    }
  }, [state.sessionId, state.dailyGameData, state.hasPlayedToday]);

  const startGame = useCallback(async () => {
    // Ensure we have daily game data before starting
    if (!state.dailyGameData) {
      console.warn('Cannot start game: Daily game data not loaded yet');
      return;
    }

    // Check if we should start daily game
    if (state.dailyGameData && !state.hasPlayedToday) {
      return startDailyGame();
    }

    // This shouldn't happen in the new simplified flow, but keeping as fallback
    console.warn('Attempting to start game when daily game already played');
  }, [state.dailyGameData, state.hasPlayedToday, startDailyGame]);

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
    const currentSelections = Array.isArray(state.userSelections) ? state.userSelections : [];
    const newSelections = [...currentSelections, newSelection];

    // Check game end conditions
    let isGameFinished = false;
    let showChallengePopup = false;
    
    // Game finishes when all rounds completed
    const requiredCorrectAnswers = state.requiredCorrectAnswers;
    const allRoundsCompleted = state.currentRound >= state.totalRounds;
    const challengeTargetReached = newScore >= requiredCorrectAnswers;
    
    // If challenge target is reached for the first time and there are still rounds left, show popup
    if (challengeTargetReached && !allRoundsCompleted && !state.showChallengeCompletedPopup && !state.challengeCompletedAndContinuing) {
      showChallengePopup = true;
    } else if (allRoundsCompleted) {
      // Game finishes when all rounds completed
      isGameFinished = true;
    }

    setState(prev => ({
      ...prev,
      score: newScore,
      userSelections: newSelections,
      gameFinished: isGameFinished,
      showChallengeCompletedPopup: showChallengePopup,
    }));

    // If game is finished, mark as played today - only save to localStorage if game was actually started
    if (isGameFinished && state.gameStarted) {
      const today = new Date().toDateString();
      localStorage.setItem('lastPlayDate', today);
      setState(prev => ({ ...prev, hasPlayedToday: true }));
    }

    // If game is finished, save results and return early
    if (isGameFinished) {
      // If this is a daily game, save results
      if (state.dailyGameData && state.sessionId) {
        try {
          const accuracy = Math.round((newScore / newSelections.length) * 100);
          
          await discordFetch(API_ENDPOINTS.DAILY_GAME_RESULTS, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-session-id': state.sessionId
            },
            body: JSON.stringify({
              dailyGameSetId: state.currentlyPlayingGameSetId || state.dailyGameData.gameSet.id,
              score: newScore,
              totalRounds: newSelections.length,
              accuracy,
              selections: newSelections
            })
          });

          // Clear saved progress when game is completed
          clearGameProgress(true);
          setState(prev => ({
            ...prev,
            hasPlayedToday: true,
          }));
          
          // After completing the game, check if there's a newer game available
          // This will re-trigger the old game detection logic if needed
          // Don't pass isInitialLoad=true so it won't auto-reset to new game
          // TEMPORARILY DISABLED: This might be causing interference with game completion
          // setTimeout(() => {
          //   checkTodayGameStatus(state.sessionId!, false);
          // }, 1000);
        } catch (error) {
          console.error('Error saving game result:', error);
        }
      }
      return; // Always return early when game is finished
    }

    // If not finished, get next pair
    // If we're playing an old game and don't have the game data, fetch it
    if (state.hasOldGame && state.currentlyPlayingGameSetId && !state.currentlyPlayingGameData) {
      // Fetch the specific game set data for the old game
      const oldGameData = await fetchGameSetData(state.currentlyPlayingGameSetId);
      if (oldGameData) {
        setState(prev => ({ ...prev, currentlyPlayingGameData: oldGameData }));
        const nextPair = oldGameData.textPairs[state.currentRound];
        if (nextPair && nextPair.aiText && nextPair.humanText) {
          setState(prev => ({
            ...prev,
            currentRound: prev.currentRound + 1,
            currentAIText: nextPair.aiText,
            currentHumanText: nextPair.humanText,
          }));
        } else {
          console.log('No next pair available in old game data, finishing game');
          setState(prev => ({ ...prev, gameFinished: true }));
        }
        return;
      }
    }

    // Use the game data for the game we're actually playing, not necessarily the latest daily game data
    const gameDataToUse = state.currentlyPlayingGameData || state.dailyGameData;
    if (gameDataToUse) {
      const nextPair = gameDataToUse.textPairs[state.currentRound]; // currentRound is 0-indexed for next pair
      
      if (nextPair && nextPair.aiText && nextPair.humanText) {
        setState(prev => ({
          ...prev,
          currentRound: prev.currentRound + 1,
          currentAIText: nextPair.aiText,
          currentHumanText: nextPair.humanText,
        }));
      } else {
        // Defensive fallback if nextPair is missing or incomplete
        console.log('No next pair available, finishing game');
        setState(prev => ({
          ...prev,
          gameFinished: true,
        }));
      }
    } else {
      // If we don't have game data, finish the game
      console.log('No game data available for next pair, finishing game');
      setState(prev => ({
        ...prev,
        gameFinished: true,
      }));
    }
  }, [state.currentRound, state.totalRounds, state.currentAIText, state.currentHumanText,
      state.score, state.userSelections, state.dailyGameData, state.sessionId, state.requiredCorrectAnswers,
      fetchGameData]);

  const resetGame = useCallback(() => {
    // Only allow reset for non-daily games
    setState(prev => {
      if (prev.dailyGameData && prev.hasPlayedToday) {
        // Don't reset if it's a daily game that's already been played
        return prev;
      }
      
      // Clear saved progress when resetting
      clearGameProgress(true);
      
      return {
        ...initialState,
        sessionId: prev.sessionId,
        dailyGameData: prev.dailyGameData,
        hasPlayedToday: prev.hasPlayedToday,
        gameDate: prev.gameDate,
        requiredCorrectAnswers: prev.requiredCorrectAnswers,
        nextGameAvailableAt: prev.nextGameAvailableAt,
        releaseScheduleLabel: prev.releaseScheduleLabel,
        releaseScheduleTimeZone: prev.releaseScheduleTimeZone,
      };
    });
  }, []);

  // Remove selectGameMode function as we no longer have game modes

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
          // Refresh today's game data - this will trigger the old game detection logic
          await checkTodayGameStatus(state.sessionId);
          // Don't automatically clear progress - let the user decide via the banner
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


  const clearOldGameAndStartFresh = useCallback(async () => {
    if (!state.sessionId) return;
    
    // First, check for the latest game data
    await checkTodayGameStatus(state.sessionId);
    
    // Clear the old saved progress
    clearGameProgress(true);
    
    // Reset to initial state but keep the updated daily game data and session
    setState(prev => ({
      ...initialState,
      sessionId: prev.sessionId,
      dailyGameData: prev.dailyGameData,
      gameDate: prev.gameDate,
      hasPlayedToday: prev.hasPlayedToday,
      requiredCorrectAnswers: prev.dailyGameData?.gameSet.challengeTargetScore || prev.requiredCorrectAnswers,
      totalRounds: prev.dailyGameData?.textPairs.length || 0,
      hasOldGame: false,
      oldGameDate: undefined,
      nextGameAvailableAt: prev.nextGameAvailableAt,
      releaseScheduleLabel: prev.releaseScheduleLabel,
      releaseScheduleTimeZone: prev.releaseScheduleTimeZone,
    }));
  }, [state.sessionId, checkTodayGameStatus]);

  const continueChallengeAfterPopup = useCallback(() => {
    setState(prev => ({
      ...prev,
      showChallengeCompletedPopup: false,
      challengeCompletedAndContinuing: true,
    }));
  }, []);

  const finishGameFromPopup = useCallback(() => {
    setState(prev => ({
      ...prev,
      showChallengeCompletedPopup: false,
      gameFinished: true,
    }));

    // If this is a daily game, save results
    if (state.dailyGameData && state.sessionId) {
      const saveResults = async () => {
        try {
          const accuracy = Math.round((state.score / state.userSelections.length) * 100);
          
          await discordFetch(API_ENDPOINTS.DAILY_GAME_RESULTS, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-session-id': state.sessionId!
            },
            body: JSON.stringify({
              dailyGameSetId: state.currentlyPlayingGameSetId || state.dailyGameData!.gameSet.id,
              score: state.score,
              totalRounds: state.userSelections.length,
              accuracy,
              selections: state.userSelections
            })
          });

          // Clear saved progress when game is completed
          clearGameProgress(true);
          setState(prev => ({
            ...prev,
            hasPlayedToday: true,
          }));
          
          // Mark as played today
          const today = new Date().toDateString();
          localStorage.setItem('lastPlayDate', today);
        } catch (error) {
          console.error('Error saving game result:', error);
        }
      };
      
      saveResults();
    }
  }, [state.dailyGameData, state.sessionId, state.score, state.userSelections, state.currentlyPlayingGameSetId]);

  return {
    state,
    startGame,
    makeSelection,
    resetGame,
    getAccuracy,
    isLoading,
    checkForNewContent,
    startDailyGame,
    gameConfig,
    fetchGameConfig,
    clearOldGameAndStartFresh,
    continueChallengeAfterPopup,
    finishGameFromPopup,
  };
};

const EASTERN_TIME_ZONE = 'America/New_York';

const offsetRegex = /(GMT|UTC)(?:(\+|-)(\d{1,2})(?::(\d{2}))?)?/;

const parseOffsetMinutes = (label: string): number => {
  const match = label.match(offsetRegex);
  if (!match) {
    return 0;
  }

  const sign = match[2] === '-' ? -1 : 1;
  const hours = match[3] ? parseInt(match[3], 10) : 0;
  const minutes = match[4] ? parseInt(match[4], 10) : 0;
  return sign * (hours * 60 + minutes);
};

const getTimeZoneOffsetMinutes = (date: Date, timeZone: string): number => {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'shortOffset',
    });

    const tzLabel =
      formatter.formatToParts(date).find((part) => part.type === 'timeZoneName')?.value || 'GMT';

    return parseOffsetMinutes(tzLabel);
  } catch (error) {
    console.warn('Failed to calculate timezone offset, defaulting to UTC', error);
    return 0;
  }
};

const getZonedDateParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  const parts = formatter.formatToParts(date);
  const getPartValue = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value || 0);

  return {
    year: getPartValue('year'),
    month: getPartValue('month'),
    day: getPartValue('day'),
  };
};

const buildEasternMidnightUtc = (reference: Date): Date => {
  const { year, month, day } = getZonedDateParts(reference, EASTERN_TIME_ZONE);
  // Use midday to capture the offset for that calendar day (covers DST transitions)
  const middayUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const offsetMinutes = getTimeZoneOffsetMinutes(middayUtc, EASTERN_TIME_ZONE);
  const midnightUtcTimestamp =
    Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMinutes * 60 * 1000;

  return new Date(midnightUtcTimestamp);
};

const getNextEasternMidnight = (reference: Date): Date => {
  const candidate = buildEasternMidnightUtc(reference);

  if (reference >= candidate) {
    const nextDay = new Date(reference);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    return buildEasternMidnightUtc(nextDay);
  }

  return candidate;
};

const computeNextGameAvailableAt = (
  nextReleaseAt?: string | Date | null,
  fallbackGameDate?: string | Date | null
): Date | undefined => {
  if (nextReleaseAt) {
    const exactReleaseDate = new Date(nextReleaseAt);
    if (!isNaN(exactReleaseDate.getTime())) {
      return exactReleaseDate;
    }
  }

  return getNextEasternMidnight(new Date());
};
