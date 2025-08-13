export interface TextEntry {
  id?: string;
  content: string;
  isAI: boolean;
  category?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TextPair {
  id?: string;
  aiText: TextEntry;
  humanText: TextEntry;
  category: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateTextEntryDto {
  content: string;
  isAI: boolean;
  category?: string;
}

export interface CreateTextPairDto {
  aiContent: string;
  humanContent: string;
  category: string;
}

export interface UpdateTextEntryDto {
  content?: string;
  isAI?: boolean;
  category?: string;
}

export interface TextEntryFilter {
  isAI?: boolean;
  category?: string;
  limit?: number;
  offset?: number;
}