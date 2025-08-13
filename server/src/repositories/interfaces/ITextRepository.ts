import { TextEntry, TextPair, CreateTextEntryDto, CreateTextPairDto, UpdateTextEntryDto, TextEntryFilter } from '../../types/text';

export interface ITextRepository {
  // Text Entry operations
  createTextEntry(data: CreateTextEntryDto): Promise<TextEntry>;
  getTextEntryById(id: string): Promise<TextEntry | null>;
  getAllTextEntries(filter?: TextEntryFilter): Promise<TextEntry[]>;
  updateTextEntry(id: string, data: UpdateTextEntryDto): Promise<TextEntry | null>;
  deleteTextEntry(id: string): Promise<boolean>;

  // Text Pair operations
  createTextPair(data: CreateTextPairDto): Promise<TextPair>;
  getTextPairById(id: string): Promise<TextPair | null>;
  getAllTextPairs(filter?: { category?: string; limit?: number; offset?: number }): Promise<TextPair[]>;
  deleteTextPair(id: string): Promise<boolean>;

  // Utility operations
  getRandomTextPairs(count: number, category?: string): Promise<TextPair[]>;
  getTextEntriesByCategory(category: string): Promise<TextEntry[]>;
  countTextEntries(filter?: TextEntryFilter): Promise<number>;
}