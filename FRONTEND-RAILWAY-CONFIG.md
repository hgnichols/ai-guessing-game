# Frontend Configuration for Railway Backend

This guide explains how to configure your React frontend to use the Railway-hosted backend.

## ✅ What's Already Done

The frontend has been updated with:
- **API Configuration**: [`src/config/api.ts`](src/config/api.ts) - Centralized API endpoint management
- **Environment Variable Support**: Uses `REACT_APP_API_URL` to configure backend URL
- **Updated Game Hook**: [`src/hooks/useGameState.ts`](src/hooks/useGameState.ts) now uses configurable API endpoints

## 🚀 Deployment Steps

### Step 1: Get Your Railway Backend URL

1. Go to your Railway project dashboard
2. Find your backend service
3. Copy the public URL (e.g., `https://your-service-name.railway.app`)

### Step 2: Configure Vercel Environment Variables

1. **Go to Vercel Dashboard**:
   - Navigate to your project
   - Go to Settings → Environment Variables

2. **Add Environment Variable**:
   ```
   Name: REACT_APP_API_URL
   Value: https://your-railway-backend.railway.app
   ```

3. **Apply to All Environments**:
   - Check: Production
   - Check: Preview  
   - Check: Development

4. **Redeploy**:
   - Go to Deployments tab
   - Click "Redeploy" on the latest deployment

### Step 3: Update Railway CORS Settings

Make sure your Railway backend allows your Vercel frontend:

1. **In Railway Environment Variables**, set:
   ```
   CORS_ORIGIN=https://your-vercel-app.vercel.app
   ```

2. **Redeploy your Railway service**

## 🔧 Local Development

For local development, create a `.env.local` file:

```env
# .env.local (for local development)
REACT_APP_API_URL=http://localhost:3001
```

This allows you to:
- Run backend locally: `npm run server`
- Run frontend locally: `npm start`
- Frontend will connect to local backend

## 🌐 Environment Configuration

| Environment | API URL | Configuration |
|-------------|---------|---------------|
| **Local Development** | `http://localhost:3001` | `.env.local` file |
| **Vercel Production** | `https://your-backend.railway.app` | Vercel Environment Variables |

## 🔍 Testing Your Configuration

### 1. Test Backend Health
Visit: `https://your-railway-backend.railway.app/health`

Should return:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 2. Test API Endpoint
Visit: `https://your-railway-backend.railway.app/api/text/game/random-texts`

Should return:
```json
{
  "aiText": { "id": "...", "content": "..." },
  "humanText": { "id": "...", "content": "..." }
}
```

### 3. Test Frontend
1. Deploy frontend to Vercel with the environment variable
2. Visit your Vercel app
3. Click "Start Game"
4. Should load texts from Railway backend

## 🐛 Troubleshooting

### Frontend Shows Loading Forever
- **Check**: Vercel environment variable is set correctly
- **Check**: Railway backend is running and accessible
- **Check**: Browser console for CORS errors

### CORS Errors
- **Fix**: Update `CORS_ORIGIN` in Railway to match your Vercel URL exactly
- **Note**: Include `https://` in the URL

### API Not Found (404)
- **Check**: Railway backend URL is correct
- **Check**: API endpoints exist at `/api/text/game/random-texts`

### Environment Variable Not Working
- **Fix**: Ensure variable name starts with `REACT_APP_`
- **Fix**: Redeploy Vercel after adding environment variables

## 📝 Quick Checklist

- [ ] Railway backend is deployed and running
- [ ] Railway `CORS_ORIGIN` is set to your Vercel URL
- [ ] Vercel `REACT_APP_API_URL` is set to your Railway URL
- [ ] Frontend is redeployed after environment variable changes
- [ ] Test backend health endpoint
- [ ] Test frontend game functionality

## 🔗 Useful URLs

Replace with your actual URLs:
- **Railway Backend**: `https://your-service.railway.app`
- **Vercel Frontend**: `https://your-app.vercel.app`
- **Health Check**: `https://your-service.railway.app/health`
- **API Endpoint**: `https://your-service.railway.app/api/text/game/random-texts`

Your frontend is now configured to use the Railway backend! 🎉