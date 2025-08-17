# Discord Activity API Configuration Fix

## Problem
When running as a Discord Activity, your app encounters CSP (Content Security Policy) errors that block API calls to your backend:

```
Refused to connect to 'https://ai-guessing-game-production.up.railway.app/api/text/game/random-texts' 
because it violates the following Content Security Policy directive: 
"connect-src https://1406709741341900921.discordsays.com/ wss://1406709741341900921.discordsays.com/ ..."
```

## Root Cause
Discord Activities run in a sandboxed iframe with strict CSP that only allows connections to Discord domains and specifically configured external domains.

## Solution

### 1. Code Changes (Already Applied)
✅ **Updated API calls to use Discord-compatible fetch wrapper**
- Modified `src/utils/discordApi.ts` with better Discord environment detection
- Updated `src/hooks/useGameState.ts` to use `discordFetch` instead of regular `fetch`
- Added proper error handling and logging for Discord API calls

### 2. Discord Developer Portal Configuration (Required)

#### Step 1: Configure URL Mappings
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application (ID: `1406709741341900921`)
3. Navigate to **Activities** → **URL Mappings**
4. Add the following URL mappings:

```
External URL: https://ai-guessing-game-production.up.railway.app/api/*
Mapped URL: /api/*
```

This tells Discord to proxy API calls through their system.

#### Step 2: Update Activity Configuration
In your Discord Activity settings:
- **Target URL**: Your frontend URL (e.g., `https://your-frontend.vercel.app`)
- **Proxy URL**: Enable if available
- **External Domains**: Add `ai-guessing-game-production.up.railway.app`

### 3. Alternative Solutions

#### Option A: Use Discord's Proxy System
Discord Activities can make API calls through Discord's proxy. Configure URL mappings as described above.

#### Option B: Move API to Same Domain
Deploy your backend to the same domain as your frontend:
- Frontend: `https://yourdomain.com`
- Backend: `https://yourdomain.com/api`

#### Option C: Use Discord SDK Commands (Advanced)
For some operations, you can use Discord SDK commands instead of direct API calls.

### 4. Environment Configuration

Update your `.env` file to handle Discord Activity context:

```bash
# Frontend Environment Variables
REACT_APP_API_URL=https://ai-guessing-game-production.up.railway.app
REACT_APP_DISCORD_CLIENT_ID=1406709741341900921

# For Discord Activities, API calls will be proxied
REACT_APP_DISCORD_PROXY_ENABLED=true
```

### 5. Testing the Fix

#### Local Testing
1. Test your app normally in a browser (should work as before)
2. The Discord-compatible fetch will automatically detect the environment

#### Discord Activity Testing
1. Deploy your updated code
2. Configure URL mappings in Discord Developer Portal
3. Test the activity in Discord
4. Check browser console for API call logs

### 6. Debugging

The updated code includes comprehensive logging:

```javascript
// Look for these logs in Discord's console:
🌐 Discord environment detected, making API call: [URL]
🔗 Using Discord SDK for API call
✅ Discord API call successful: 200
❌ Discord API call failed: [error details]
```

### 7. Fallback Strategy

If Discord's proxy system doesn't work immediately:

1. **Temporary workaround**: Use a CORS proxy service
2. **Long-term solution**: Move your API to the same domain as your frontend
3. **Alternative**: Use Discord's webhook system for data persistence

### 8. Discord Activity Approval

Note that Discord Activities with external API calls may require additional review:
- Clearly document your API usage in the activity description
- Ensure your API endpoints are secure and rate-limited
- Follow Discord's Activity Guidelines

## Current Status

✅ **Code Updated**: All fetch calls now use Discord-compatible wrapper  
⏳ **Discord Configuration**: Needs URL mapping setup in Developer Portal  
⏳ **Testing**: Requires deployment and Discord Activity testing  

## Next Steps

1. **Deploy the updated code** to your hosting platform
2. **Configure URL mappings** in Discord Developer Portal
3. **Test the activity** in Discord to verify API calls work
4. **Monitor logs** for any remaining CSP or API issues

## Support Resources

- [Discord Activities Documentation](https://discord.com/developers/docs/activities/overview)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [CSP and Discord Activities Guide](https://discord.com/developers/docs/activities/development-guides#content-security-policy)