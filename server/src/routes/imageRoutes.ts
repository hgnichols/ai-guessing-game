import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

export function createImageRoutes(prisma: PrismaClient): Router {
    const router = Router();

    router.get('/:id', async (req: Request, res: Response): Promise<void> => {
        try {
            const { id } = req.params;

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

                res.setHeader('Content-Type', type);
                res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
                res.send(buffer);
            } else {
                // It's a regular URL, redirect
                res.redirect(imageUrl);
            }
        } catch (error) {
            console.error('Error serving image:', error);
            res.status(500).send('Internal Server Error');
        }
    });

    return router;
}
