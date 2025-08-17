# Discord Activity API Configuration Fix

## Problem
When running as a Discord Activity, your app encounters CSP (Content Security Policy) errors that block API calls to your backend:

```
Refused to connect to 'https://ai-guessing-game-production.up.railway.app/api/text/game/random-texts'
because it violates the following Content Security Policy directive:
"connect-src https://1406709741341900921.discordsays.com/ wss://1406709741341900921.discordsays.com/ ..."
```

## Root Cause
Discord Activities run in a sandboxed iframe with strict CSP that only allows connections to Discord domains and specifically configured external domains. The Discord SDK is not fully available in the current context, causing API calls to be blocked.

## Solution

### 1. Code Changes (Already Applied)
✅ **Updated API calls to use Discord-compatible fetch wrapper**
- Modified `src/utils/discordApi.ts` with Discord proxy URL fallback
- Updated `src/hooks/useGameState.ts` to use `discordFetch` instead of regular `fetch`
- Added graceful fallback with informative error messages
- Added fallback game data when API calls are blocked
- Fixed TypeScript errors and improved error handling

### 2. Discord Developer Portal Configuration (Required)

#### Step 1: Configure URL Mappings (Primary Solution)
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application (ID: `1406709741341900921`)
3. Navigate to **Activities** → **URL Mappings**
4. Add the following URL mappings:

```
External URL: https://ai-guessing-game-production.up.railway.app/api/*
Mapped URL: /api/*
```

This tells Discord to proxy API calls through their system to your backend.

**Note**: URL Mappings may not be immediately available for all Discord applications. If you don't see this option, the feature may still be rolling out.

#### Step 2: Update Activity Configuration
In your Discord Activity settings:
- **Target URL**: Your frontend URL (e.g., `https://your-frontend.vercel.app`)
- **Proxy URL**: Enable if available
- **External Domains**: Add `ai-guessing-game-production.up.railway.app`

### 3. Current Workaround (Implemented)

The code now includes an automatic fallback strategy:

#### Fallback Strategy
1. **Discord Proxy Attempt**: Tries to use Discord's proxy domain (`https://1406709741341900921.discordsays.com/api/*`)
2. **Graceful Degradation**: If API calls fail, shows informative fallback content
3. **User Guidance**: Provides clear instructions about Discord Developer Portal configuration

#### Alternative Solutions

**Option A: Move API to Same Domain**
Deploy your backend to the same domain as your frontend:
- Frontend: `https://yourdomain.com`
- Backend: `https://yourdomain.com/api`

**Option B: Use CORS Proxy (Temporary)**
Use a CORS proxy service as a temporary workaround while configuring Discord properly.

**Option C: Discord SDK Commands (Advanced)**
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
⚠️ Discord SDK not fully available, CSP will block direct API calls
🔄 Attempting workaround using Discord proxy domain...
🔗 Trying Discord proxy URL: https://1406709741341900921.discordsays.com/api/*
✅ Discord proxy call successful: 200
❌ Discord proxy failed: [error details]
🚫 Discord CSP is blocking API calls. The app will work in limited mode.
📋 To fix this, configure URL mappings in Discord Developer Portal
```

### 7. Current App Behavior

**With the latest updates:**

✅ **Graceful Degradation**: App continues to work even when API calls are blocked
✅ **User Feedback**: Clear messages explain Discord CSP restrictions
✅ **Fallback Content**: Informative placeholder content when API is unavailable
✅ **Comprehensive Logging**: Detailed debugging information in console
✅ **Automatic Retry**: Attempts Discord proxy URLs automatically

**User Experience:**
- App loads and displays Discord integration status
- If API calls fail, users see helpful messages explaining the limitation
- Game can still be played with fallback content
- Clear guidance provided for fixing the issue

### 8. Discord Activity Approval

Note that Discord Activities with external API calls may require additional review:
- Clearly document your API usage in the activity description
- Ensure your API endpoints are secure and rate-limited
- Follow Discord's Activity Guidelines

## Current Status

✅ **Code Updated**: All fetch calls now use Discord-compatible wrapper with fallbacks
✅ **Error Handling**: Comprehensive error handling and user feedback
✅ **Graceful Degradation**: App works in limited mode when API is blocked
✅ **TypeScript Fixed**: All type errors resolved
⏳ **Discord Configuration**: URL mapping setup recommended in Developer Portal

## Next Steps

1. **Deploy the updated code** to your hosting platform
2. **Test the activity** in Discord - it should now work with fallback content
3. **Configure URL mappings** in Discord Developer Portal for full functionality
4. **Monitor logs** to see if Discord proxy URLs work automatically

## Expected Behavior Now

**Immediate (with current code):**
- App loads successfully in Discord
- Shows informative messages about CSP restrictions
- Provides fallback game content
- Discord activity updates work properly
- No more cryptic error messages

**After Discord Configuration:**
- Full API functionality restored
- Real game content loads properly
- All features work as intended

## Support Resources

- [Discord Activities Documentation](https://discord.com/developers/docs/activities/overview)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [CSP and Discord Activities Guide](https://discord.com/developers/docs/activities/development-guides#content-security-policy)