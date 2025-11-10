import { ReleaseScheduleMetadata } from '../config/scheduleConfig';

export interface TextEntry {
  id?: string;
  content: string;
  isAI: boolean;
  basedOnTextId?: string | null;
  basedOnText?: TextEntry | null;
  aiVersions?: TextEntry[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateTextEntryDto {
  content: string;
  isAI: boolean;
  basedOnTextId?: string | null;
}

export interface UpdateTextEntryDto {
  content?: string;
  isAI?: boolean;
}

export interface TextEntryFilter {
  isAI?: boolean;
  limit?: number;
  offset?: number;
}

// Daily Game Set Types
export interface DailyGameSet {
  id: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  challengeTargetScore: number;
  textEntries?: DailyGameSetEntry[];
  userResults?: UserGameResult[];
}

export interface DailyGameSetEntry {
  id: string;
  dailyGameSetId: string;
  textEntryId: string;
  orderIndex: number;
  textEntry?: TextEntry;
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

export interface UserSelection {
  round: number;
  selectedText: string;
  selectedAI: boolean;
  wasCorrect: boolean;
  aiText: string;
  humanText: string;
}

export interface CreateDailyGameSetDto {
  date: Date;
  aiTextIds: string[];
  humanTextIds: string[];
  challengeTargetScore?: number;
}

export interface DailyGameData {
  gameSet: DailyGameSet;
  textPairs: Array<{
    aiText: TextEntry;
    humanText: TextEntry;
    round: number;
  }>;
  userResult?: UserGameResult;
  nextReleaseAt?: Date;
  releaseSchedule?: ReleaseScheduleMetadata;
}

export interface CreateUserGameResultDto {
  sessionId: string;
  dailyGameSetId: string;
  score: number;
  totalRounds: number;
  accuracy: number;
  selections: UserSelection[];
}
