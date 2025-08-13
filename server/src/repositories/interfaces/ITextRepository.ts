import { TextEntry, CreateTextEntryDto, UpdateTextEntryDto, TextEntryFilter } from '../../types/text';

export interface ITextRepository {
  // Text Entry operations
  createTextEntry(data: CreateTextEntryDto): Promise<TextEntry>;
  getTextEntryById(id: string): Promise<TextEntry | null>;
  getAllTextEntries(filter?: TextEntryFilter): Promise<TextEntry[]>;
  updateTextEntry(id: string, data: UpdateTextEntryDto): Promise<TextEntry | null>;
  deleteTextEntry(id: string): Promise<boolean>;

  // Utility operations
  getRandomTextEntries(count: number, isAI: boolean): Promise<TextEntry[]>;
  getRandomTextEntry(isAI: boolean): Promise<TextEntry | null>;
  countTextEntries(filter?: TextEntryFilter): Promise<number>;
}