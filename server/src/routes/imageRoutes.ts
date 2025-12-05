import { Router, Request, Response } from 'express';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';

export function createImageRoutes(prisma: PrismaClient): Router {
    const router = Router();

    router.get('/:id', async (req: Request, res: Response): Promise<void> => {
        try {
            const { id } = req.params;

            // Strip extension if present (e.g. "123.png" -> "123")
            const cleanId = id.split('.')[0];
            console.log(`🖼️ Image request: id="${id}", cleanId="${cleanId}"`);

            const entry = await prisma.pictureEntry.findUnique({
                where: { id: cleanId },
                select: { imageUrl: true }
            });

            if (!entry || !entry.imageUrl) {
                res.status(404).send(`Image not found: ${cleanId} (original: ${id})`);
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

                res.setHeader('Content-Type', type);
                res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
                res.send(buffer);
            } else {
                // Proxy the image
                try {
                    const response = await axios({
                        method: 'get',
                        url: imageUrl,
                        responseType: 'stream',
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                        }
                    });

                    // Forward content type
                    if (response.headers['content-type']) {
                        res.setHeader('Content-Type', response.headers['content-type']);
                    }

                    // Cache for 1 day
                    res.setHeader('Cache-Control', 'public, max-age=86400');

                    // Pipe the image stream to the response
                    response.data.pipe(res);
                } catch (proxyError) {
                    console.error('Error proxying image:', proxyError);
                    // Fallback to redirect if proxy fails
                    res.redirect(imageUrl);
                }
            }
        } catch (error) {
            console.error('Error serving image:', error);
            res.status(500).send('Internal Server Error');
        }
    });

    return router;
}
