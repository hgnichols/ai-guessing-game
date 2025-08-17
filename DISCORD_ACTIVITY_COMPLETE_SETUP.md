# Complete Discord Activity Setup Guide

Your AI Guessing Game is now fully configured as a Discord Activity! This guide covers everything you need to know to deploy and test it.

## 🎯 What's Been Implemented

### ✅ Frontend Discord Integration
- **Discord SDK**: Latest `@discord/embedded-app-sdk` v2.2.0
- **Environment Detection**: Automatically detects Discord iframe context
- **Authentication**: Multi-layered auth with fallbacks for different Discord contexts
- **Activity Updates**: Rich presence updates based on game state
- **API Handling**: Discord-compatible fetch with proxy URL support
- **Graceful Degradation**: Works even when Discord API calls are blocked

### ✅ Deployment Configuration
- **CSP Headers**: Proper Content Security Policy for Discord embedding
- **Frame Ancestors**: Allows embedding in Discord domains
- **CORS Support**: Backend configured for Discord domains
- **Activity Manifest**: Discord Activity metadata file

## 🚀 Discord Developer Portal Setup

### Step 1: Create Discord Application
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Name it "AI Guessing Game"
4. Save the **Application ID** - this is your `DISCORD_CLIENT_ID`

### Step 2: Configure Activities
1. In your Discord Application, go to **Activities**
2. Click "Create Activity" or "New Activity"
3. Fill in the details:
   - **Name**: AI Guessing Game
   - **Description**: Can you tell the difference between AI and human writing?
   - **Target URL**: `https://your-deployed-frontend-url.vercel.app`
   - **Supported Platforms**: Desktop, Mobile
   - **Age Rating**: Everyone

### Step 3: Configure URL Mappings (Critical!)
1. Go to **Activities** → **URL Mappings**
2. Add this mapping:
   - **Prefix**: `/api/`
   - **Target**: `https://ai-guessing-game-production.up.railway.app/api/`

This allows your Discord Activity to make API calls to your backend.

### Step 4: Upload Rich Presence Assets (Optional)
1. Go to **Rich Presence** → **Art Assets**
2. Upload images:
   - `game-logo`: Main game logo (1024x1024)
   - `playing`: Playing icon (512x512)
   - `completed`: Game complete icon (512x512)
   - `waiting`: Waiting icon (512x512)

## 🔧 Environment Configuration

### Create .env file:
```bash
# Frontend Environment Variables
REACT_APP_API_URL=https://ai-guessing-game-production.up.railway.app
REACT_APP_DISCORD_CLIENT_ID=your_discord_application_id_here

# Discord Activity Configuration
REACT_APP_DISCORD_ACTIVITY_NAME=AI Guessing Game
REACT_APP_DISCORD_ACTIVITY_DESCRIPTION=Can you tell the difference between AI and human writing?
```

## 🌐 Deployment

### Frontend (Vercel)
1. Deploy your frontend to Vercel
2. Set environment variables in Vercel dashboard
3. The `vercel.json` is already configured with proper headers

### Backend (Railway)
Your backend is already deployed and configured with CORS for Discord domains.

## 🧪 Testing

### Local Testing
```bash
npm run dev
```
- Visit `http://localhost:3000`
- Should work normally as a web app
- No Discord features should appear

### Discord Activity Testing
1. Enable Developer Mode in Discord
2. Use your Discord Activity in a server
3. Check browser console for logs:
   ```
   🎮 Initializing Discord integration...
   ✅ Discord SDK ready!
   ✅ User authenticated directly: {username: "..."}
   🌐 Discord environment detected, making API call
   ```

## 🎮 Discord Activity Features

### When Running in Discord:
- Shows Discord username in header
- Updates Discord activity status based on game state
- Uses Discord user ID for consistent sessions
- Handles API calls through Discord proxy
- Responsive design for Discord's iframe

### When Running as Web App:
- No Discord-specific UI elements
- Uses localStorage for sessions
- Direct API calls to backend
- Full functionality preserved

## 🔍 Troubleshooting

### Common Issues:

**1. API Calls Blocked**
- **Symptom**: Console shows CSP errors
- **Solution**: Configure URL mappings in Discord Developer Portal

**2. Authentication Fails**
- **Symptom**: "Discord authentication failed" errors
- **Solution**: Check Discord Client ID and Activity configuration

**3. Activity Not Loading**
- **Symptom**: Blank screen in Discord
- **Solution**: Check CSP headers and frame-ancestors configuration

**4. CORS Errors**
- **Symptom**: Network errors from backend
- **Solution**: Ensure backend allows Discord domains in CORS

### Debug Mode:
Open browser console in Discord and look for detailed logs:
```javascript
// Enable debug logging
localStorage.setItem('discord-debug', 'true');
```

## 📋 Deployment Checklist

- [ ] Discord Application created with correct Client ID
- [ ] Discord Activity configured with your frontend URL
- [ ] URL mappings configured: `/api/` → `your-backend-url/api/`
- [ ] Environment variables set in deployment platform
- [ ] Frontend deployed with updated code
- [ ] Backend CORS configured for Discord domains
- [ ] Activity tested in Discord environment

## 🎉 Success Indicators

When everything is working correctly:

### In Discord:
- Activity loads without errors
- Shows "🎮 Playing as [username] in Discord" header
- API calls succeed (check console logs)
- Game functions normally
- Discord activity status updates

### In Web Browser:
- No Discord-specific UI elements
- Game works normally
- All features functional

## 📚 Additional Resources

- [Discord Activities Documentation](https://discord.com/developers/docs/activities/overview)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord Activities Examples](https://github.com/discord/embedded-app-sdk)

## 🔄 Next Steps

1. **Deploy** your updated code
2. **Configure** Discord Developer Portal settings
3. **Test** the activity in Discord
4. **Monitor** console logs for any issues
5. **Submit** for Discord review if required

Your AI Guessing Game is now ready to be a fully functional Discord Activity! 🎮