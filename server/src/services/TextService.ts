import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import { TextEntry, CreateTextEntryDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';

export class TextService {
  constructor(private textRepository: ITextRepository) {}

  async createTextEntry(data: CreateTextEntryDto): Promise<TextEntry> {
    return await this.textRepository.createTextEntry(data);
  }

  async getTextEntryById(id: string): Promise<TextEntry | null> {
    return await this.textRepository.getTextEntryById(id);
  }

  async getAllTextEntries(filter?: TextEntryFilter): Promise<TextEntry[]> {
    return await this.textRepository.getAllTextEntries(filter);
  }

  async updateTextEntry(id: string, data: UpdateTextEntryDto): Promise<TextEntry | null> {
    return await this.textRepository.updateTextEntry(id, data);
  }

  async deleteTextEntry(id: string): Promise<boolean> {
    return await this.textRepository.deleteTextEntry(id);
  }

  async getRandomTextEntries(count: number, isAI: boolean): Promise<TextEntry[]> {
    if (count <= 0) {
      throw new Error('Count must be greater than 0');
    }

    return await this.textRepository.getRandomTextEntries(count, isAI);
  }

  async getRandomTextEntry(isAI: boolean): Promise<TextEntry | null> {
    return await this.textRepository.getRandomTextEntry(isAI);
  }

  async countTextEntries(filter?: TextEntryFilter): Promise<number> {
    return await this.textRepository.countTextEntries(filter);
  }

  async getGameData(): Promise<{
    aiText: TextEntry | null;
    humanText: TextEntry | null;
    totalAITexts: number;
    totalHumanTexts: number;
  }> {
    const [aiText, humanText, totalAITexts, totalHumanTexts] = await Promise.all([
      this.getRandomTextEntry(true),
      this.getRandomTextEntry(false),
      this.countTextEntries({ isAI: true }),
      this.countTextEntries({ isAI: false })
    ]);
    
    return {
      aiText,
      humanText,
      totalAITexts,
      totalHumanTexts
    };
  }

  async getStatistics(): Promise<{
    totalTextEntries: number;
    totalAIEntries: number;
    totalHumanEntries: number;
  }> {
    const [
      totalTextEntries,
      totalAIEntries,
      totalHumanEntries
    ] = await Promise.all([
      this.textRepository.countTextEntries(),
      this.textRepository.countTextEntries({ isAI: true }),
      this.textRepository.countTextEntries({ isAI: false })
    ]);

    return {
      totalTextEntries,
      totalAIEntries,
      totalHumanEntries
    };
  }
}