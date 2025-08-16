import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  isAdmin?: boolean;
}

/**
 * Middleware to authenticate admin requests
 * Requires X-Admin-Key header with valid admin key
 */
export const authenticateAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const adminKey = req.headers['x-admin-key'] as string;
  const expectedAdminKey = process.env.ADMIN_API_KEY;

  // Check if admin key is configured
  if (!expectedAdminKey) {
    console.error('ADMIN_API_KEY environment variable not configured');
    res.status(500).json({ 
      error: 'Server configuration error',
      message: 'Admin authentication not properly configured'
    });
    return;
  }

  // Check if admin key is provided
  if (!adminKey) {
    console.warn('Admin endpoint accessed without authentication key');
    res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Admin key required. Provide X-Admin-Key header.'
    });
    return;
  }

  // Validate admin key
  if (adminKey !== expectedAdminKey) {
    console.warn('Admin endpoint accessed with invalid key');
    res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Invalid admin key'
    });
    return;
  }

  // Authentication successful
  req.isAdmin = true;
  console.log('Admin authentication successful');
  next();
};

/**
 * Rate limiting middleware for admin endpoints
 * Allows only 5 requests per hour per IP
 */
const adminRequestCounts = new Map<string, { count: number; resetTime: number }>();

export const rateLimitAdmin = (req: Request, res: Response, next: NextFunction): void => {
  const clientIP = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour
  const maxRequests = 5;

  // Get or create request count for this IP
  let requestData = adminRequestCounts.get(clientIP);
  
  if (!requestData || now > requestData.resetTime) {
    // Reset or create new window
    requestData = {
      count: 0,
      resetTime: now + windowMs
    };
    adminRequestCounts.set(clientIP, requestData);
  }

  // Check if limit exceeded
  if (requestData.count >= maxRequests) {
    const resetIn = Math.ceil((requestData.resetTime - now) / 1000 / 60); // minutes
    res.status(429).json({
      error: 'Too Many Requests',
      message: `Admin endpoint rate limit exceeded. Try again in ${resetIn} minutes.`,
      retryAfter: resetIn * 60
    });
    return;
  }

  // Increment count and proceed
  requestData.count++;
  next();
};

/**
 * Combined middleware for admin endpoints
 * Applies both authentication and rate limiting
 */
export const protectAdmin = [rateLimitAdmin, authenticateAdmin];