import { PrismaClient } from '@prisma/client';
import { PictureContentService } from './PictureContentService';

interface CacheEntry {
    value: number;
    timestamp: number;
}

export class DailyPictureGameService {
    private prisma: PrismaClient;
    private pictureContentService: PictureContentService;
    private dailyAverageCache: CacheEntry | null = null;
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.pictureContentService = new PictureContentService(prisma);
    }

    async generateDailyPictureGameSet(date: Date, rounds: number = 5) {
        try {
            console.log(`🚀 Generating daily picture game set for ${date.toDateString()}...`);

            // Create the game set container
            const gameSet = await this.prisma.dailyPictureGameSet.create({
                data: {
                    date: date,
                    challengeTargetScore: Math.ceil(rounds * 0.6), // Default to 60% correct to win
                },
            });

            // Calculate set index for 5-game rotation (0-4)
            // Use time value to get day number, then modulo 5
            const dayNumber = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
            const setIndex = dayNumber % 5;
            console.log(`🔄 Using image set index: ${setIndex} (Day ${dayNumber})`);

            // Generate pairs
            for (let i = 0; i < rounds; i++) {
                console.log(`🖼️ Generating picture pair ${i + 1}/${rounds}...`);
                const pair = await this.pictureContentService.generatePicturePair(i, setIndex, date);

                if (pair) {
                    // Link real image
                    await this.prisma.dailyPictureGameSetEntry.create({
                        data: {
                            dailyPictureGameSetId: gameSet.id,
                            pictureEntryId: pair.realEntry.id,
                            orderIndex: i * 2, // Even index
                        },
                    });

                    // Link AI image
                    await this.prisma.dailyPictureGameSetEntry.create({
                        data: {
                            dailyPictureGameSetId: gameSet.id,
                            pictureEntryId: pair.aiEntry.id,
                            orderIndex: i * 2 + 1, // Odd index
                        },
                    });
                }
            }

            console.log('✅ Daily picture game set created successfully!');
            return gameSet;
        } catch (error) {
            console.error('❌ Error generating daily picture game set:', JSON.stringify(error, null, 2));
            if (error instanceof Error) {
                console.error('Error message:', error.message);
                console.error('Error stack:', error.stack);
            }
            return null;
        }
    }

    async getLatestGameData(sessionId?: string) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

        console.log(`🖼️ Fetching latest picture game data for ${today.toISOString()} (Range: ${today.toISOString()} - ${tomorrow.toISOString()})...`);

        // Use findMany to see if we can find ANY game set, to debug why findFirst might be failing or if there are duplicates
        const gameSets = await this.prisma.dailyPictureGameSet.findMany({
            where: {
                date: {
                    gte: today,
                    lt: tomorrow,
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            include: {
                pictureEntries: {
                    select: {
                        orderIndex: true,
                        pictureEntry: {
                            select: {
                                id: true,
                                isAI: true,
                                originalQuery: true,
                                searchQuery: true,
                                // imageUrl is excluded to prevent P5000 error (payload too large)
                            }
                        }
                    },
                    orderBy: {
                        orderIndex: 'asc',
                    },
                },
            },
        });

        console.log(`🔍 Found ${gameSets.length} game sets for today.`);

        let gameSet = gameSets.length > 0 ? gameSets[0] : null;

        if (!gameSet) {
            console.log('⚠️ No picture game set found for today, attempting to generate one...');

            // Generate a new game set
            const newGameSet = await this.generateDailyPictureGameSet(today);

            if (newGameSet) {
                console.log('✅ Successfully generated new picture game set:', newGameSet.id);
                // Fetch it again with relations
                gameSet = await this.prisma.dailyPictureGameSet.findUnique({
                    where: { id: newGameSet.id },
                    include: {
                        pictureEntries: {
                            select: {
                                orderIndex: true,
                                pictureEntry: {
                                    select: {
                                        id: true,
                                        isAI: true,
                                        originalQuery: true,
                                        searchQuery: true,
                                        // imageUrl is excluded
                                    }
                                }
                            },
                            orderBy: {
                                orderIndex: 'asc',
                            },
                        },
                    },
                });
            } else {
                console.error('❌ Failed to generate daily picture game set');
                return null;
            }
        }

        if (!gameSet) {
            console.error('❌ Failed to retrieve game set after generation');
            return null;
        }

        console.log(`✅ Found game set ${gameSet.id} with ${gameSet.pictureEntries.length} entries`);

        // Check if the game set is empty (no entries)
        if (gameSet && gameSet.pictureEntries.length === 0) {
            console.warn(`⚠️ Found empty game set ${gameSet.id}, deleting and regenerating...`);

            // Delete the empty set
            await this.prisma.dailyPictureGameSet.delete({
                where: { id: gameSet.id }
            });

            // Try to generate a new one
            const newSet = await this.generateDailyPictureGameSet(today);
            if (newSet) {
                gameSet = await this.prisma.dailyPictureGameSet.findUnique({
                    where: { id: newSet.id },
                    include: {
                        pictureEntries: {
                            select: {
                                orderIndex: true,
                                pictureEntry: {
                                    select: {
                                        id: true,
                                        isAI: true,
                                        originalQuery: true,
                                        searchQuery: true,
                                        // imageUrl is excluded
                                    }
                                }
                            },
                            orderBy: {
                                orderIndex: 'asc',
                            },
                        },
                    },
                });
            } else {
                gameSet = null;
            }
        }

        if (!gameSet) return null;

        let userResult = null;
        if (sessionId) {
            userResult = await this.prisma.userPictureGameResult.findUnique({
                where: {
                    sessionId_dailyPictureGameSetId: {
                        sessionId,
                        dailyPictureGameSetId: gameSet.id,
                    },
                },
            });
        }

        // Format for frontend
        // We need to group entries into pairs
        const pairs = [];
        const entries = gameSet.pictureEntries;

        for (let i = 0; i < entries.length; i += 2) {
            if (i + 1 < entries.length) {
                // Randomize left/right position for frontend, but keep track of which is AI
                const entry1 = entries[i].pictureEntry;
                const entry2 = entries[i + 1].pictureEntry;

                // Construct image URLs pointing to the backend endpoint
                // Use absolute URL so frontend on Vercel can fetch from Railway backend
                const backendUrl = process.env.PUBLIC_URL || 'http://localhost:3001';
                const entry1WithUrl = { ...entry1, imageUrl: `${backendUrl}/api/images/${entry1.id}` };
                const entry2WithUrl = { ...entry2, imageUrl: `${backendUrl}/api/images/${entry2.id}` };

                pairs.push({
                    id: `${entry1.id}-${entry2.id}`,
                    images: [entry1WithUrl, entry2WithUrl], // Frontend will shuffle this or we can shuffle here
                });
            }
        }

        return {
            gameSetId: gameSet.id,
            date: gameSet.date,
            targetScore: gameSet.challengeTargetScore,
            pairs,
            userResult,
        };
    }

    async saveUserResult(data: {
        sessionId: string;
        dailyPictureGameSetId: string;
        score: number;
        totalRounds: number;
        accuracy: number;
        selections: any;
    }) {
        return await this.prisma.userPictureGameResult.create({
            data,
        });
    }

    async getDailyAverageScore(date?: Date): Promise<number | null> {
        const targetDate = date || new Date();
        targetDate.setHours(0, 0, 0, 0);

        // Check cache if no specific date is provided (assuming we mostly care about today's average)
        // or if the requested date is today
        const isToday = targetDate.getTime() === new Date().setHours(0, 0, 0, 0);

        if (isToday && this.dailyAverageCache) {
            const now = Date.now();
            if (now - this.dailyAverageCache.timestamp < this.CACHE_TTL) {
                console.log(`📦 Returning cached daily average score: ${this.dailyAverageCache.value}`);
                return this.dailyAverageCache.value;
            }
        }

        console.log(`📊 Calculating daily average score for picture game on ${targetDate.toISOString()}...`);

        // Get all game sets for the specified date (handling potential duplicates)
        const gameSets = await this.prisma.dailyPictureGameSet.findMany({
            where: {
                date: {
                    gte: targetDate,
                    lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000),
                },
            },
        });

        if (gameSets.length === 0) {
            console.log('❌ No picture game set found for date:', targetDate);
            return null;
        }

        console.log(`✅ Found ${gameSets.length} game set(s): ${gameSets.map(gs => gs.id).join(', ')}`);

        const gameSetIds = gameSets.map(gs => gs.id);

        // Get all user results for these game sets
        const userResults = await this.prisma.userPictureGameResult.findMany({
            where: {
                dailyPictureGameSetId: {
                    in: gameSetIds
                },
            },
            select: {
                score: true,
            },
        });

        console.log(`Found ${userResults.length} user results across ${gameSets.length} game sets`);

        if (userResults.length === 0) {
            return 0;
        }

        // Calculate the average score
        const totalScore = userResults.reduce((sum, result) => sum + result.score, 0);
        const averageScore = totalScore / userResults.length;
        const roundedScore = Math.round(averageScore * 100) / 100;

        console.log(`Total score: ${totalScore}, Average: ${averageScore}`);

        // Update cache if it's for today
        if (isToday) {
            this.dailyAverageCache = {
                value: roundedScore,
                timestamp: Date.now()
            };
        }

        return roundedScore; // Round to 2 decimal places
    }
}
