import { ITextRepository } from './interfaces/ITextRepository';
import { TextEntry, CreateTextEntryDto, UpdateTextEntryDto, TextEntryFilter } from '../types/text';
import { PrismaClient } from '@prisma/client';

export class PrismaTextRepository implements ITextRepository {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async createTextEntry(data: CreateTextEntryDto): Promise<TextEntry> {
    const createData: any = {
      content: data.content,
      isAI: data.isAI,
    };

    // Only add basedOnTextId if it's provided and not null
    if (data.basedOnTextId) {
      createData.basedOnTextId = data.basedOnTextId;
    }

    const textEntry = await this.prisma.textEntry.create({
      data: createData,
    });

    return this.mapTextEntryToDto(textEntry);
  }

  async getTextEntryById(id: string): Promise<TextEntry | null> {
    const textEntry = await this.prisma.textEntry.findUnique({
      where: { id },
    });

    return textEntry ? this.mapTextEntryToDto(textEntry) : null;
  }

  async getAllTextEntries(filter: TextEntryFilter = {}): Promise<TextEntry[]> {
    const where: any = {};

    if (filter.isAI !== undefined) {
      where.isAI = filter.isAI;
    }

    const textEntries = await this.prisma.textEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(filter.limit && { take: filter.limit }),
      ...(filter.offset && { skip: filter.offset }),
    });

    return textEntries.map(entry => this.mapTextEntryToDto(entry));
  }

  async updateTextEntry(id: string, data: UpdateTextEntryDto): Promise<TextEntry | null> {
    try {
      const updateData: any = {};
      if (data.content !== undefined) {
        updateData.content = data.content;
      }
      if (data.isAI !== undefined) {
        updateData.isAI = data.isAI;
      }

      const updated = await this.prisma.textEntry.update({
        where: { id },
        data: updateData,
      });

      return this.mapTextEntryToDto(updated);
    } catch (error) {
      // If record not found, return null
      return null;
    }
  }

  async deleteTextEntry(id: string): Promise<boolean> {
    try {
      await this.prisma.textEntry.delete({
        where: { id },
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async getRandomTextEntries(count: number, isAI: boolean): Promise<TextEntry[]> {
    const where = { isAI };

    // Get total count first
    const totalCount = await this.prisma.textEntry.count({ where });
    
    if (totalCount === 0) {
      return [];
    }

    // Generate random offsets and fetch records
    const randomEntries: TextEntry[] = [];
    const usedOffsets = new Set<number>();

    while (randomEntries.length < Math.min(count, totalCount)) {
      const randomOffset = Math.floor(Math.random() * totalCount);
      
      if (!usedOffsets.has(randomOffset)) {
        usedOffsets.add(randomOffset);
        
        const entries = await this.prisma.textEntry.findMany({
          where,
          skip: randomOffset,
          take: 1,
        });

        if (entries.length > 0) {
          randomEntries.push(this.mapTextEntryToDto(entries[0]));
        }
      }
    }

    return randomEntries;
  }

  async getRandomTextEntry(isAI: boolean): Promise<TextEntry | null> {
    const entries = await this.getRandomTextEntries(1, isAI);
    return entries.length > 0 ? entries[0] : null;
  }

  async countTextEntries(filter: TextEntryFilter = {}): Promise<number> {
    const where: any = {};

    if (filter.isAI !== undefined) {
      where.isAI = filter.isAI;
    }

    return await this.prisma.textEntry.count({ where });
  }

  private mapTextEntryToDto(entry: any): TextEntry {
    return {
      id: entry.id,
      content: entry.content,
      isAI: entry.isAI,
      basedOnTextId: entry.basedOnTextId,
      basedOnText: entry.basedOnText ? this.mapTextEntryToDto(entry.basedOnText) : null,
      aiVersions: entry.aiVersions ? entry.aiVersions.map((ai: any) => this.mapTextEntryToDto(ai)) : undefined,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    };
  }
}