import { PrismaClient } from '@prisma/client';

export class PrismaConnection {
  private static instance: PrismaConnection;
  private prisma: PrismaClient;
  private isConnected: boolean = false;

  private constructor() {
    this.prisma = new PrismaClient({
      log: ['query', 'info', 'warn', 'error'],
    });
  }

  public static getInstance(): PrismaConnection {
    if (!PrismaConnection.instance) {
      PrismaConnection.instance = new PrismaConnection();
    }
    return PrismaConnection.instance;
  }

  public async connect(): Promise<void> {
    if (this.isConnected) {
      console.log('Database already connected');
      return;
    }

    try {
      const dbUrl = process.env.DATABASE_URL;
      console.log('Attempting to connect to database...');
      if (dbUrl) {
        const protocol = dbUrl.split('://')[0];
        const maskedUrl = dbUrl.replace(/:\/\/(.*)@/, '://***:***@');
        console.log(`DATABASE_URL protocol: ${protocol}`);
        console.log(`DATABASE_URL (masked): ${maskedUrl}`);
      } else {
        console.error('DATABASE_URL is NOT defined in environment variables');
      }

      await this.prisma.$connect();
      this.isConnected = true;
      console.log('Connected to PostgreSQL via Prisma');
    } catch (error) {
      console.error('Failed to connect to PostgreSQL:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    try {
      await this.prisma.$disconnect();
      this.isConnected = false;
      console.log('Disconnected from PostgreSQL');
    } catch (error) {
      console.error('Error disconnecting from PostgreSQL:', error);
      throw error;
    }
  }

  public getClient(): PrismaClient {
    return this.prisma;
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }
}