# CORS Configuration for Production Deployment

## ⚠️ DEPRECATED - Use New Solution Instead

**This guide is outdated.** For the permanent solution that handles dynamic Vercel deployments automatically, see:

👉 **[CORS_SOLUTION.md](CORS_SOLUTION.md)** - Complete automatic solution

## Quick Fix for Dynamic Deployments

Instead of updating this variable every deployment, use:

```
CORS_ORIGIN=https://*.vercel.app
```

This will automatically allow all your Vercel deployments without manual updates.

---

## Legacy Information (For Reference Only)

### Original Issue
The CORS error was caused by the backend not allowing requests from your Vercel frontend domain.

### Original Solution (Manual Updates Required)
Set this environment variable in your Railway dashboard:

```
CORS_ORIGIN=https://ai-guessing-game-n28mu74e5-hgnichols-projects.vercel.app
```

**Problem**: This required manual updates every deployment.

### New Solution (Automatic)
```
CORS_ORIGIN=https://*.vercel.app
```

**Benefit**: Works with all deployments automatically.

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