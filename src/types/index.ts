// Text pair data structure
export interface TextPair {
  id: number;
  aiText: string;
  humanText: string;
  category?: string;
}

// Game state interface
export interface GameState {
  currentPairIndex: number;
  score: number;
  totalPairs: number;
  gameStarted: boolean;
  gameFinished: boolean;
  userSelections: UserSelection[];
}

// User selection tracking
export interface UserSelection {
  pairId: number;
  selectedAI: boolean; // true if user selected the AI option
  wasCorrect: boolean;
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