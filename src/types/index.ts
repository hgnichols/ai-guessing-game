// Text entry data structure
export interface TextEntry {
  id: string;
  content: string;
  isAI: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// Game data from backend
export interface GameData {
  aiText: TextEntry | null;
  humanText: TextEntry | null;
  totalAITexts: number;
  totalHumanTexts: number;
}

// Game state interface
export interface GameState {
  currentRound: number;
  score: number;
  totalRounds: number;
  gameStarted: boolean;
  gameFinished: boolean;
  userSelections: UserSelection[];
  currentAIText: TextEntry | null;
  currentHumanText: TextEntry | null;
}

// User selection tracking
export interface UserSelection {
  round: number;
  selectedText: string; // the text content that was selected
  selectedAI: boolean; // true if user selected the AI option
  wasCorrect: boolean;
  aiText: string;
  humanText: string;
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