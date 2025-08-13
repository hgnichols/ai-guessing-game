import { ITextRepository } from './interfaces/ITextRepository';
import { TextEntry, TextPair, CreateTextEntryDto, CreateTextPairDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';
import { TextEntryModel } from '../models/TextEntry';
import { TextPairModel } from '../models/TextPair';
import mongoose from 'mongoose';

export class MongoTextRepository implements ITextRepository {
  
  async createTextEntry(data: CreateTextEntryDto): Promise<TextEntry> {
    const textEntry = new TextEntryModel(data);
    const saved = await textEntry.save();
    return saved.toJSON() as TextEntry;
  }

  async getTextEntryById(id: string): Promise<TextEntry | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }
    
    const textEntry = await TextEntryModel.findById(id);
    return textEntry ? textEntry.toJSON() as TextEntry : null;
  }

  async getAllTextEntries(filter: TextEntryFilter = {}): Promise<TextEntry[]> {
    const query: any = {};
    
    if (filter.isAI !== undefined) {
      query.isAI = filter.isAI;
    }
    
    if (filter.category) {
      query.category = filter.category;
    }

    let queryBuilder = TextEntryModel.find(query).sort({ createdAt: -1 });
    
    if (filter.limit) {
      queryBuilder = queryBuilder.limit(filter.limit);
    }
    
    if (filter.offset) {
      queryBuilder = queryBuilder.skip(filter.offset);
    }

    const textEntries = await queryBuilder.exec();
    return textEntries.map(entry => entry.toJSON() as TextEntry);
  }

  async updateTextEntry(id: string, data: UpdateTextEntryDto): Promise<TextEntry | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    const updated = await TextEntryModel.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );
    
    return updated ? updated.toJSON() as TextEntry : null;
  }

  async deleteTextEntry(id: string): Promise<boolean> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return false;
    }

    const result = await TextEntryModel.findByIdAndDelete(id);
    return result !== null;
  }

  async createTextPair(data: CreateTextPairDto): Promise<TextPair> {
    // Create AI text entry
    const aiTextEntry = new TextEntryModel({
      content: data.aiContent,
      isAI: true,
      category: data.category
    });
    const savedAiText = await aiTextEntry.save();

    // Create human text entry
    const humanTextEntry = new TextEntryModel({
      content: data.humanContent,
      isAI: false,
      category: data.category
    });
    const savedHumanText = await humanTextEntry.save();

    // Create text pair
    const textPair = new TextPairModel({
      aiTextId: savedAiText._id,
      humanTextId: savedHumanText._id,
      category: data.category
    });
    const savedPair = await textPair.save();

    // Return populated pair
    const populatedPair = await TextPairModel.findById(savedPair._id)
      .populate('aiTextId')
      .populate('humanTextId');

    if (!populatedPair) {
      throw new Error('Failed to create text pair');
    }

    return this.mapTextPairDocument(populatedPair);
  }

  async getTextPairById(id: string): Promise<TextPair | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    const textPair = await TextPairModel.findById(id)
      .populate('aiTextId')
      .populate('humanTextId');

    return textPair ? this.mapTextPairDocument(textPair) : null;
  }

  async getAllTextPairs(filter: { category?: string; limit?: number; offset?: number } = {}): Promise<TextPair[]> {
    const query: any = {};
    
    if (filter.category) {
      query.category = filter.category;
    }

    let queryBuilder = TextPairModel.find(query)
      .populate('aiTextId')
      .populate('humanTextId')
      .sort({ createdAt: -1 });
    
    if (filter.limit) {
      queryBuilder = queryBuilder.limit(filter.limit);
    }
    
    if (filter.offset) {
      queryBuilder = queryBuilder.skip(filter.offset);
    }

    const textPairs = await queryBuilder.exec();
    return textPairs.map(pair => this.mapTextPairDocument(pair));
  }

  async deleteTextPair(id: string): Promise<boolean> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return false;
    }

    // Get the pair to delete associated text entries
    const textPair = await TextPairModel.findById(id);
    if (!textPair) {
      return false;
    }

    // Delete associated text entries
    await TextEntryModel.findByIdAndDelete(textPair.aiTextId);
    await TextEntryModel.findByIdAndDelete(textPair.humanTextId);

    // Delete the pair
    const result = await TextPairModel.findByIdAndDelete(id);
    return result !== null;
  }

  async getRandomTextPairs(count: number, category?: string): Promise<TextPair[]> {
    const matchStage: any = {};
    if (category) {
      matchStage.category = category;
    }

    const pipeline = [
      { $match: matchStage },
      { $sample: { size: count } },
      {
        $lookup: {
          from: 'textentries',
          localField: 'aiTextId',
          foreignField: '_id',
          as: 'aiText'
        }
      },
      {
        $lookup: {
          from: 'textentries',
          localField: 'humanTextId',
          foreignField: '_id',
          as: 'humanText'
        }
      },
      {
        $unwind: '$aiText'
      },
      {
        $unwind: '$humanText'
      }
    ];

    const results = await TextPairModel.aggregate(pipeline);
    return results.map(result => this.mapAggregatedTextPair(result));
  }

  async getTextEntriesByCategory(category: string): Promise<TextEntry[]> {
    const textEntries = await TextEntryModel.find({ category }).sort({ createdAt: -1 });
    return textEntries.map(entry => entry.toJSON() as TextEntry);
  }

  async countTextEntries(filter: TextEntryFilter = {}): Promise<number> {
    const query: any = {};
    
    if (filter.isAI !== undefined) {
      query.isAI = filter.isAI;
    }
    
    if (filter.category) {
      query.category = filter.category;
    }

    return await TextEntryModel.countDocuments(query);
  }

  private mapTextPairDocument(doc: any): TextPair {
    return {
      id: doc._id.toString(),
      aiText: doc.aiTextId.toJSON(),
      humanText: doc.humanTextId.toJSON(),
      category: doc.category,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    };
  }

  private mapAggregatedTextPair(doc: any): TextPair {
    return {
      id: doc._id.toString(),
      aiText: {
        id: doc.aiText._id.toString(),
        content: doc.aiText.content,
        isAI: doc.aiText.isAI,
        category: doc.aiText.category,
        createdAt: doc.aiText.createdAt,
        updatedAt: doc.aiText.updatedAt
      },
      humanText: {
        id: doc.humanText._id.toString(),
        content: doc.humanText.content,
        isAI: doc.humanText.isAI,
        category: doc.humanText.category,
        createdAt: doc.humanText.createdAt,
        updatedAt: doc.humanText.updatedAt
      },
      category: doc.category,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    };
  }
}