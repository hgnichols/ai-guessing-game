# CORS Configuration for Production Deployment

## Issue Fixed
The CORS error was caused by the backend not allowing requests from your Vercel frontend domain.

## Changes Made

### 1. Updated Server Configuration
- Modified `server/src/server.ts` to include your actual Vercel domain
- Added support for RegExp patterns to match Vercel deployment URLs
- Updated TypeScript types to support both string and RegExp origins

### 2. Environment Variable Setup
You need to set the `CORS_ORIGIN` environment variable on Railway:

#### Railway Environment Variable
Set this environment variable in your Railway dashboard:

```
CORS_ORIGIN=https://ai-guessing-game-n28mu74e5-hgnichols-projects.vercel.app
```

#### For Multiple Domains (Optional)
If you have multiple frontend domains, separate them with commas:

```
CORS_ORIGIN=https://ai-guessing-game-n28mu74e5-hgnichols-projects.vercel.app,https://your-custom-domain.com
```

## How to Set Environment Variables on Railway

1. Go to your Railway dashboard
2. Select your backend project
3. Go to the "Variables" tab
4. Add a new variable:
   - **Name**: `CORS_ORIGIN`
   - **Value**: `https://ai-guessing-game-n28mu74e5-hgnichols-projects.vercel.app`
5. Save the changes
6. Redeploy your backend service

## Verification

After setting the environment variable and redeploying:

1. Your frontend should be able to make requests to the backend
2. The CORS error should be resolved
3. You can verify by checking the browser's network tab - the preflight OPTIONS request should succeed

## Fallback Configuration

If the environment variable is not set, the server will default to allowing your specific Vercel domain and any `*.vercel.app` subdomain.

## Notes

- The server automatically handles both development (`http://localhost:3000`) and production origins
- RegExp pattern `/https:\/\/.*\.vercel\.app$/` allows any Vercel deployment URL
- The `credentials: true` setting allows cookies and authentication headers