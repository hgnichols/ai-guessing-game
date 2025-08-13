import { ITextRepository } from '../repositories/interfaces/ITextRepository';
import { TextEntry, TextPair, CreateTextEntryDto, CreateTextPairDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';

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

  async createTextPair(data: CreateTextPairDto): Promise<TextPair> {
    // Validate that the contents are different
    if (data.aiContent.trim() === data.humanContent.trim()) {
      throw new Error('AI and human text content must be different');
    }

    return await this.textRepository.createTextPair(data);
  }

  async getTextPairById(id: string): Promise<TextPair | null> {
    return await this.textRepository.getTextPairById(id);
  }

  async getAllTextPairs(filter?: { category?: string; limit?: number; offset?: number }): Promise<TextPair[]> {
    return await this.textRepository.getAllTextPairs(filter);
  }

  async deleteTextPair(id: string): Promise<boolean> {
    return await this.textRepository.deleteTextPair(id);
  }

  async getRandomTextPairs(count: number, category?: string): Promise<TextPair[]> {
    if (count <= 0) {
      throw new Error('Count must be greater than 0');
    }

    return await this.textRepository.getRandomTextPairs(count, category);
  }

  async getTextEntriesByCategory(category: string): Promise<TextEntry[]> {
    if (!category.trim()) {
      throw new Error('Category cannot be empty');
    }

    return await this.textRepository.getTextEntriesByCategory(category);
  }

  async countTextEntries(filter?: TextEntryFilter): Promise<number> {
    return await this.textRepository.countTextEntries(filter);
  }

  async getGameData(count: number = 10, category?: string): Promise<{
    textPairs: TextPair[];
    totalAvailable: number;
  }> {
    const textPairs = await this.getRandomTextPairs(count, category);
    const totalAvailable = await this.countTextPairs(category);
    
    return {
      textPairs,
      totalAvailable
    };
  }

  async getCategories(): Promise<string[]> {
    // Get all unique categories from text pairs
    const allPairs = await this.textRepository.getAllTextPairs();
    const categories = [...new Set(allPairs.map(pair => pair.category))];
    return categories.sort();
  }

  async getStatistics(): Promise<{
    totalTextEntries: number;
    totalAIEntries: number;
    totalHumanEntries: number;
    totalTextPairs: number;
    categoriesCount: number;
  }> {
    const [
      totalTextEntries,
      totalAIEntries,
      totalHumanEntries,
      allPairs,
      categories
    ] = await Promise.all([
      this.textRepository.countTextEntries(),
      this.textRepository.countTextEntries({ isAI: true }),
      this.textRepository.countTextEntries({ isAI: false }),
      this.textRepository.getAllTextPairs(),
      this.getCategories()
    ]);

    return {
      totalTextEntries,
      totalAIEntries,
      totalHumanEntries,
      totalTextPairs: allPairs.length,
      categoriesCount: categories.length
    };
  }

  private async countTextPairs(category?: string): Promise<number> {
    const filter = category ? { category } : {};
    const pairs = await this.textRepository.getAllTextPairs(filter);
    return pairs.length;
  }
}