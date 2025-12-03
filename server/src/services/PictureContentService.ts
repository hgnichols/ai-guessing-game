import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';
import axios from 'axios';
import { v2 as cloudinary } from 'cloudinary';

export class PictureContentService {
    private prisma: PrismaClient;
    private openai: OpenAI;
    private googleApiKey: string;
    private googleCx: string;

    // Fallback images to use when API keys are missing or generation fails
    private fallbackRealImages = [
        { url: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e', query: 'nature landscape' },
        { url: 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94', query: 'sunset clouds' },
        { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e', query: 'beach ocean' },
        { url: 'https://images.unsplash.com/photo-1519681393798-3828fb4090bb', query: 'mountain lake' },
        { url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d', query: 'forest trees' },
        { url: 'https://images.unsplash.com/photo-1501854140884-074bf86ee911', query: 'colorful space nebula' },
        { url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c', query: 'healthy food salad' },
        { url: 'https://images.unsplash.com/photo-1517849845537-4d257902454a', query: 'cute dog puppy' },
        { url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba', query: 'cute cat kitten' },
        { url: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8', query: 'vintage car' }
    ];

    private fallbackAIImages = [
        { url: 'https://img.freepik.com/free-photo/digital-painting-mountain-with-colorful-tree-foreground_1340-25699.jpg', query: 'fantasy landscape' },
        { url: 'https://img.freepik.com/free-photo/cyberpunk-city-street-night-with-neon-lights-futuristic-architecture_1217-3364.jpg', query: 'cyberpunk city' },
        { url: 'https://img.freepik.com/free-photo/3d-rendering-biorobots-concept_23-2149524398.jpg', query: 'futuristic robot' },
        { url: 'https://img.freepik.com/free-photo/digital-art-style-illustration-majestic-dragon_23-2151113107.jpg', query: 'dragon creature' },
        { url: 'https://img.freepik.com/free-photo/view-astronaut-spacesuit-snowy-forest_23-2150899842.jpg', query: 'astronaut in forest' },
        { url: 'https://img.freepik.com/free-photo/futuristic-moon-background_23-2150930725.jpg', query: 'alien planet' },
        { url: 'https://img.freepik.com/free-photo/painting-mountain-lake-with-mountain-background_188544-9126.jpg', query: 'surreal lake' },
        { url: 'https://img.freepik.com/free-photo/cute-robot-wearing-glasses-3d-rendering_188544-23963.jpg', query: 'cute robot' },
        { url: 'https://img.freepik.com/free-photo/vibrant-colors-flow-abstract-wave-pattern-generated-by-ai_188544-9781.jpg', query: 'abstract waves' },
        { url: 'https://img.freepik.com/free-photo/colorful-bird-with-feathers-that-are-blue-orange_1340-28387.jpg', query: 'exotic bird' }
    ];

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY || 'dummy-key', // Prevent crash on missing key
        });
        this.googleApiKey = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY || '';
        this.googleCx = process.env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID || '';

        // Configure Cloudinary
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
            api_key: process.env.CLOUDINARY_API_KEY || '',
            api_secret: process.env.CLOUDINARY_API_SECRET || ''
        });
    }

    private async retryOperation<T>(operation: () => Promise<T>, operationName: string, maxRetries: number = 3): Promise<T> {
        let lastError: any;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error;
                const isLastAttempt = attempt === maxRetries;

                if (isLastAttempt) {
                    console.error(`❌ ${operationName} failed after ${maxRetries} attempts.`);
                    throw error;
                }

                const delay = 1000 * Math.pow(2, attempt - 1); // 1s, 2s, 4s
                console.warn(`⚠️ ${operationName} failed (Attempt ${attempt}/${maxRetries}). Retrying in ${delay}ms... Error: ${error instanceof Error ? error.message : String(error)}`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }

        throw lastError;
    }

    async generatePicturePair(roundIndex: number, setIndex: number, _date: Date) {
        try {
            // Try to generate using APIs first
            if (process.env.OPENAI_API_KEY && process.env.GOOGLE_CUSTOM_SEARCH_API_KEY && process.env.CLOUDINARY_CLOUD_NAME) {
                return await this.generateFromAPIs(roundIndex, setIndex);
            } else {
                console.log('⚠️ Missing API keys or Cloudinary config, using fallback images.');
                return await this.generateFromFallbacks(roundIndex, setIndex);
            }
        } catch (error) {
            console.error('❌ Error generating picture pair, falling back to static images:', error);
            return await this.generateFromFallbacks(roundIndex, setIndex);
        }
    }

    private async generateFromAPIs(roundIndex: number, setIndex: number) {
        // 1. Generate a search query using GPT-3.5
        const query = await this.retryOperation(
            () => this.generateSearchQuery(),
            'Generate Search Query'
        );
        console.log(`🔍 Generated search query: "${query}"`);

        // 2. Fetch a real image from Google
        const realImageUrl = await this.retryOperation(
            async () => {
                const url = await this.fetchGoogleImage(query);
                if (!url) throw new Error('No image found');
                return url;
            },
            'Fetch Google Image'
        );
        console.log(`📸 Found real image: ${realImageUrl.substring(0, 50)}...`);

        // 3. Generate an AI image using DALL-E based on the same query
        const aiImageUrl = await this.retryOperation(
            async () => {
                const url = await this.generateAIImage(query);
                if (!url) throw new Error('Failed to generate AI image');
                return url;
            },
            'Generate AI Image'
        );
        console.log(`🎨 Generated AI image: ${aiImageUrl.substring(0, 50)}...`);

        // 4. Upload to Cloudinary with fixed public IDs to overwrite old images
        console.log('☁️ Uploading images to Cloudinary...');

        // REVERTED: Use setIndex for 5-day rotation to save storage costs
        const realPublicId = `daily_game_set_${setIndex}_round_${roundIndex}_real`;
        const aiPublicId = `daily_game_set_${setIndex}_round_${roundIndex}_ai`;

        const realCloudinaryUrl = await this.retryOperation(
            () => this.uploadToCloudinary(realImageUrl, realPublicId),
            'Upload Real Image to Cloudinary'
        );

        const aiCloudinaryUrl = await this.retryOperation(
            () => this.uploadToCloudinary(aiImageUrl, aiPublicId),
            'Upload AI Image to Cloudinary'
        );

        if (!realCloudinaryUrl || !aiCloudinaryUrl) {
            throw new Error('Failed to upload images to Cloudinary');
        }

        // 5. Save both to database (reusing entries if they exist)
        return await this.savePairToDb(realCloudinaryUrl, aiCloudinaryUrl, query, setIndex, roundIndex);
    }

    private async uploadToCloudinary(url: string, publicId: string): Promise<string | null> {
        // Let retryOperation handle errors
        const result = await cloudinary.uploader.upload(url, {
            public_id: publicId,
            overwrite: true,
            invalidate: true, // Invalidate CDN cache
            resource_type: 'image'
        });
        return result.secure_url;
    }

    private async generateFromFallbacks(roundIndex: number, setIndex: number) {
        // Pick random fallback images
        const realItem = this.fallbackRealImages[Math.floor(Math.random() * this.fallbackRealImages.length)];
        const aiItem = this.fallbackAIImages[Math.floor(Math.random() * this.fallbackAIImages.length)];

        console.log(`🔄 Using fallback images: Real="${realItem.query}", AI="${aiItem.query}"`);

        // Even for fallbacks, we should try to upload to Cloudinary if configured, 
        // to maintain the "replace images" behavior and consistent URL structure.
        // If Cloudinary is missing, we fall back to the original URLs.

        let realUrl = realItem.url;
        let aiUrl = aiItem.url;

        if (process.env.CLOUDINARY_CLOUD_NAME) {
            // REVERTED: Use setIndex for 5-day rotation
            const realPublicId = `daily_game_set_${setIndex}_round_${roundIndex}_real`;
            const aiPublicId = `daily_game_set_${setIndex}_round_${roundIndex}_ai`;

            try {
                const realCloudinaryUrl = await this.retryOperation(
                    () => this.uploadToCloudinary(realItem.url, realPublicId),
                    'Upload Fallback Real Image'
                );

                const aiCloudinaryUrl = await this.retryOperation(
                    () => this.uploadToCloudinary(aiItem.url, aiPublicId),
                    'Upload Fallback AI Image'
                );

                if (realCloudinaryUrl) realUrl = realCloudinaryUrl;
                if (aiCloudinaryUrl) aiUrl = aiCloudinaryUrl;
            } catch (error) {
                console.error('Failed to upload fallbacks to Cloudinary, using original URLs:', error);
            }
        }

        return await this.savePairToDb(
            realUrl,
            aiUrl,
            realItem.query,
            setIndex,
            roundIndex
        );
    }

    private async savePairToDb(realImageUrl: string, aiImageUrl: string, query: string, setIndex: number, roundIndex: number) {
        // Manual upsert logic for Real Image
        let realEntry = await this.prisma.pictureEntry.findFirst({
            where: {
                setIndex,
                roundIndex,
                isAI: false
            }
        });

        if (realEntry) {
            // Update existing
            realEntry = await this.prisma.pictureEntry.update({
                where: { id: realEntry.id },
                data: {
                    imageUrl: realImageUrl,
                    originalQuery: query,
                    updatedAt: new Date()
                }
            });
        } else {
            // Create new
            realEntry = await this.prisma.pictureEntry.create({
                data: {
                    imageUrl: realImageUrl,
                    isAI: false,
                    originalQuery: query,
                    setIndex,
                    roundIndex
                }
            });
        }

        // Manual upsert logic for AI Image
        let aiEntry = await this.prisma.pictureEntry.findFirst({
            where: {
                setIndex,
                roundIndex,
                isAI: true
            }
        });

        if (aiEntry) {
            // Update existing
            aiEntry = await this.prisma.pictureEntry.update({
                where: { id: aiEntry.id },
                data: {
                    imageUrl: aiImageUrl,
                    searchQuery: query,
                    pairedWithId: realEntry.id,
                    updatedAt: new Date()
                }
            });
        } else {
            // Create new
            aiEntry = await this.prisma.pictureEntry.create({
                data: {
                    imageUrl: aiImageUrl,
                    isAI: true,
                    searchQuery: query,
                    pairedWithId: realEntry.id,
                    setIndex,
                    roundIndex
                }
            });
        }

        return { realEntry, aiEntry };
    }

    private async generateSearchQuery(): Promise<string> {
        // No try-catch here, let retryOperation handle it
        const categories = [
            'Nature & Landscapes', 'Architecture & Buildings', 'Food & Drink',
            'Animals & Wildlife', 'Technology & Gadgets', 'Transportation',
            'Space & Astronomy', 'Fantasy & Sci-Fi', 'History & Vintage',
            'Art & Abstract', 'Sports & Hobbies', 'Fashion & Clothing',
            'Music & Instruments', 'Science & Laboratory', 'Underwater World'
        ];

        const randomCategory = categories[Math.floor(Math.random() * categories.length)];

        const response = await this.openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'system',
                    content: `You are a creative assistant generating simple, visual search queries for a picture guessing game. 
                    The user will provide a category. You must generate a specific, interesting, and visual search query within that category.
                    
                    Rules:
                    1. Return ONLY the query text, nothing else.
                    2. Be specific (e.g., instead of "dog", say "golden retriever playing fetch").
                    3. Avoid generic or cliché terms.
                    4. Ensure the subject is easy to visualize and distinct.
                    5. Do not use quotes or punctuation in the output.`
                },
                {
                    role: 'user',
                    content: `Generate a visual search query for the category: "${randomCategory}".`
                }
            ],
            max_tokens: 30,
            temperature: 1.0, // Increased for more variety
        });

        return response.choices[0]?.message?.content?.trim() || 'cute puppy';
    }

    private async fetchGoogleImage(query: string): Promise<string | null> {
        if (!this.googleApiKey || !this.googleCx) {
            console.warn('⚠️ Google Search credentials missing. Skipping real image fetch.');
            return null;
        }

        // No try-catch here, let retryOperation handle it
        console.log(`🔍 Fetching Google image for query: "${query}"`);
        const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
            headers: {
                'Referer': 'https://ai-guessing-game-nine.vercel.app'
            },
            params: {
                key: this.googleApiKey,
                cx: this.googleCx,
                q: query,
                searchType: 'image',
                num: 1,
                safe: 'active',
                imgSize: 'medium', // Medium size fits tiles better without being cut off
                imgType: 'photo', // Prefer photos over clipart for better quality
            },
        });

        if (response.data.items && response.data.items.length > 0) {
            console.log(`✅ Found Google image: ${response.data.items[0].link}`);
            return response.data.items[0].link;
        }
        console.warn('⚠️ No items found in Google Search response');
        return null;
    }

    private async generateAIImage(prompt: string): Promise<string | null> {
        // No try-catch here, let retryOperation handle it
        const response = await this.openai.images.generate({
            model: "dall-e-2", // Using DALL-E 2 for cost efficiency as requested
            prompt: prompt,
            n: 1,
            size: "512x512", // Standard size
            response_format: "url",
        });

        if (!response.data || response.data.length === 0) {
            return null;
        }
        return response.data[0]?.url || null;
    }
}
