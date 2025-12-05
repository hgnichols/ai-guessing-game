import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

interface ImageCacheEntry {
    type: 'buffer' | 'redirect';
    data: Buffer | string;
    contentType?: string;
    timestamp: number;
}

class LRUCache<K, V> {
    private capacity: number;
    private cache: Map<K, V>;

    constructor(capacity: number) {
        this.capacity = capacity;
        this.cache = new Map<K, V>();
    }

    get(key: K): V | undefined {
        if (!this.cache.has(key)) return undefined;

        // Refresh item (move to end)
        const value = this.cache.get(key)!;
        this.cache.delete(key);
        this.cache.set(key, value);
        return value;
    }

    set(key: K, value: V): void {
        if (this.cache.has(key)) {
            this.cache.delete(key);
        } else if (this.cache.size >= this.capacity) {
            // Remove oldest item (first in Map)
            const firstKey = this.cache.keys().next().value;
            if (firstKey) this.cache.delete(firstKey);
        }
        this.cache.set(key, value);
    }
}

// Cache limit set to 20 items (enough for current game ~10 images + buffer)
// TTL handled by checking timestamp on retrieval
const imageCache = new LRUCache<string, ImageCacheEntry>(20);
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

export function createImageRoutes(prisma: PrismaClient): Router {
    const router = Router();

    router.get('/:id', async (req: Request, res: Response): Promise<void> => {
        try {
            const { id } = req.params;

            // Check cache first
            const cached = imageCache.get(id);
            if (cached) {
                const now = Date.now();
                if (now - cached.timestamp < CACHE_TTL) {
                    console.log(`📦 Serving image from cache: ${id}`);
                    if (cached.type === 'buffer') {
                        res.setHeader('Content-Type', cached.contentType || 'image/jpeg');
                        res.setHeader('Cache-Control', 'public, max-age=31536000');
                        res.send(cached.data);
                    } else {
                        res.redirect(cached.data as string);
                    }
                    return;
                }
            }

            console.log(`🖼️ Fetching image from DB: ${id}`);
            const entry = await prisma.pictureEntry.findUnique({
                where: { id },
                select: { imageUrl: true }
            });

            if (!entry || !entry.imageUrl) {
                res.status(404).send('Image not found');
                return;
            }

            const { imageUrl } = entry;

            // Check if it's a data URI
            if (imageUrl.startsWith('data:')) {
                const matches = imageUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);

                if (!matches || matches.length !== 3) {
                    res.status(500).send('Invalid image data');
                    return;
                }

                const type = matches[1];
                const buffer = Buffer.from(matches[2], 'base64');

                // Cache the buffer
                imageCache.set(id, {
                    type: 'buffer',
                    data: buffer,
                    contentType: type,
                    timestamp: Date.now()
                });

                res.setHeader('Content-Type', type);
                res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
                res.send(buffer);
            } else {
                // It's a regular URL, cache the redirect
                imageCache.set(id, {
                    type: 'redirect',
                    data: imageUrl,
                    timestamp: Date.now()
                });

                res.redirect(imageUrl);
            }
        } catch (error) {
            console.error('Error serving image:', error);
            res.status(500).send('Internal Server Error');
        }
    });

    return router;
}
