export interface TextEntry {
  id?: string;
  content: string;
  isAI: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateTextEntryDto {
  content: string;
  isAI: boolean;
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