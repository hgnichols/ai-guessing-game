# Discord URL Mappings Setup Guide

Based on the Discord documentation at https://discord.com/developers/docs/activities/development-guides#url-mapping

## Your Current API Endpoints

From your app configuration, these are the API endpoints that need mapping:

1. `https://ai-guessing-game-production.up.railway.app/api/text/game/random-texts`
2. `https://ai-guessing-game-production.up.railway.app/api/daily-game/today`
3. `https://ai-guessing-game-production.up.railway.app/api/daily-game/results`
4. `https://ai-guessing-game-production.up.railway.app/api/daily-game/new-content`
5. `https://ai-guessing-game-production.up.railway.app/api/daily-game/average-score/today`

## Discord URL Mappings Configuration

### Step 1: Access Discord Developer Portal
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application (ID: `1406709741341900921`)
3. Navigate to **Activities** → **URL Mappings**

### Step 2: Add URL Mappings

According to Discord's documentation, you need to configure **Prefix** and **Target** pairs:

#### Mapping 1: General API Endpoints
- **Prefix**: `/api/`
- **Target**: `https://ai-guessing-game-production.up.railway.app/api/`

This single mapping will handle all your API endpoints because they all start with `/api/`.

### Step 3: How It Works

When your Discord Activity makes a request to:
```
https://1406709741341900921.discordsays.com/api/daily-game/average-score/today
```

Discord will:
1. Match the prefix `/api/`
2. Replace it with the target `https://ai-guessing-game-production.up.railway.app/api/`
3. Forward the request to: `https://ai-guessing-game-production.up.railway.app/api/daily-game/average-score/today`

## Alternative: Specific Mappings (if needed)

If the general mapping doesn't work, you can create specific mappings:

#### Mapping 1: Text Game API
- **Prefix**: `/api/text/`
- **Target**: `https://ai-guessing-game-production.up.railway.app/api/text/`

#### Mapping 2: Daily Game API
- **Prefix**: `/api/daily-game/`
- **Target**: `https://ai-guessing-game-production.up.railway.app/api/daily-game/`

## Testing the Configuration

### Step 1: Deploy Your Updated Code
Make sure your latest code changes are deployed to your hosting platform.

### Step 2: Test in Discord Activity
1. Open your Discord Activity
2. Check the browser console for API call logs
3. Look for these success messages:
   ```
   🔍 Discord proxy response: {status: 200, contentType: 'application/json'}
   ✅ Discord proxy call successful with JSON response
   ```

### Step 3: Verify API Responses
- Average score should load properly (not show "N/A")
- Game content should load (not return null)
- All API endpoints should return JSON instead of HTML

## Common Issues & Solutions

### Issue 1: Still Getting HTML Responses
**Problem**: Discord proxy returns HTML instead of JSON
**Solution**: Check that your prefix exactly matches your API paths

### Issue 2: 404 Errors
**Problem**: Discord can't find the target URL
**Solution**: Verify your Railway backend URL is correct and accessible

### Issue 3: CORS Errors
**Problem**: Backend rejects requests from Discord domains
**Solution**: Ensure your backend CORS allows Discord domains:
```javascript
const corsOptions = {
  origin: [
    'https://discord.com',
    'https://*.discord.com',
    'https://*.discordapp.com',
    'https://1406709741341900921.discordsays.com'
  ]
};
```

## Verification Checklist

- [ ] URL mapping configured: `/api/` → `https://ai-guessing-game-production.up.railway.app/api/`
- [ ] Latest code deployed to hosting platform
- [ ] Backend CORS allows Discord domains
- [ ] Discord Activity tested and API calls successful
- [ ] Console shows JSON responses instead of HTML
- [ ] Average score loads properly in UI
- [ ] Game content loads without fallback messages

## Expected Results

After correct configuration:
- ✅ All API calls return JSON data
- ✅ Average score displays real values
- ✅ Game loads actual content
- ✅ No more "Discord proxy returned non-JSON response" errors
- ✅ Console shows successful API call logs