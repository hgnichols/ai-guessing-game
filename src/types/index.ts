// Text entry data structure
export interface TextEntry {
  id: string;
  content: string;
  isAI: boolean;
  basedOnTextId?: string | null;
  basedOnText?: TextEntry | null;
  aiVersions?: TextEntry[];
  createdAt?: Date;
  updatedAt?: Date;
}

// Picture entry data structure
export interface PictureEntry {
  id: string;
  imageUrl: string;
  isAI: boolean;
  searchQuery?: string | null;
  originalQuery?: string | null;
  pairedWithId?: string | null;
}

export interface PicturePair {
  id: string;
  images: PictureEntry[];
}

// Game data from backend (legacy)
export interface GameData {
  aiText: TextEntry | null;
  humanText: TextEntry | null;
  totalAITexts: number;
  totalHumanTexts: number;
}

// Daily game data structures
export interface DailyGameSet {
  id: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  challengeTargetScore: number;
}

export interface ReleaseSchedule {
  cronExpression: string;
  timeZone: string;
  displayLabel: string;
}

export interface DailyGameData {
  gameSet: DailyGameSet;
  textPairs: Array<{
    aiText: TextEntry;
    humanText: TextEntry;
    round: number;
  }>;
  userResult?: UserGameResult;
  nextReleaseAt?: Date | string;
  releaseSchedule?: ReleaseSchedule;
}

export interface DailyPictureGameData {
  gameSetId: string;
  date: Date;
  targetScore: number;
  pairs: PicturePair[];
  userResult?: UserGameResult;
}

export interface UserGameResult {
  id: string;
  sessionId: string;
  dailyGameSetId: string;
  score: number;
  totalRounds: number;
  accuracy: number;
  selections: UserSelection[];
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Game configuration from server
export interface GameConfig {
  contentPairCount: number;
  requiredCorrectAnswers: number;
}

// Game balance configuration from server (legacy)
export interface GameBalanceConfig {
  challenge: {
    targetScore: number;
    maxAttempts: number;
  };
  daily: {
    note: string;
  };
}

// User selection tracking
export interface UserSelection {
  round: number;
  selectedText?: string; // the text content that was selected
  selectedImageId?: string; // the image ID that was selected
  selectedAI: boolean; // true if user selected the AI option
  wasCorrect: boolean;
  aiText?: string;
  humanText?: string;
  aiImageId?: string;
  realImageId?: string;
}

// Game state interface
export interface GameState {
  currentRound: number;
  score: number;
  totalRounds: number;
  gameStarted: boolean;
  gameFinished: boolean;
  userSelections: UserSelection[];

  // Text Game State
  currentAIText: TextEntry | null;
  currentHumanText: TextEntry | null;
  hasPlayedTextToday: boolean;
  textScore: number;
  textTotalRounds: number;

  // Picture Game State
  currentPicturePair: PicturePair | null;
  hasPlayedPictureToday: boolean;
  pictureScore: number;
  pictureTotalRounds: number;
  dailyPictureGameData?: DailyPictureGameData;

  // Daily game specific fields
  dailyGameData?: DailyGameData;
  sessionId?: string;
  hasPlayedToday: boolean; // Kept for backward compatibility
  gameDate?: Date;
  requiredCorrectAnswers: number;
  // Old game detection
  hasOldGame: boolean;
  oldGameDate?: Date;
  // Track which game set the user is actually playing (may differ from dailyGameData.gameSet.id)
  currentlyPlayingGameSetId?: string;
  // Store the game data for the game currently being played (may be old game data)
  currentlyPlayingGameData?: DailyGameData;
  // Challenge completion popup
  showChallengeCompletedPopup: boolean;
  challengeCompletedAndContinuing: boolean;
  nextGameAvailableAt?: Date;
  releaseScheduleLabel?: string;
  releaseScheduleTimeZone?: string;
}

// Props for TextOption component
export interface TextOptionProps {
  text: string;
  isAI: boolean;
  position: 'left' | 'right';
  onSelect: (isAI: boolean) => void;
  disabled: boolean;
}

// Props for FeedbackMessage component
export interface FeedbackProps {
  isCorrect: boolean;
  message: string;
}

// Props for ScoreDisplay component
export interface ScoreDisplayProps {
  score: number;
  total: number;
  current: number;
  requiredCorrectAnswers?: number;
}

// Props for Button component
export interface ButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'success' | 'danger';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  className?: string;
}
