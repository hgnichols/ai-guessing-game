# Discord Activity Setup Guide

This guide will help you convert your AI Guessing Game into a Discord Activity that users can play directly within Discord channels.

## 🎯 Overview

Your web app has been enhanced with Discord Activity support while maintaining full compatibility with normal web usage. The Discord integration only activates when running inside Discord's iframe environment.

## 📋 Prerequisites

1. **Discord Developer Account**: You need access to the Discord Developer Portal
2. **HTTPS Deployment**: Discord Activities require HTTPS URLs
3. **Domain Verification**: Your domain must be verified with Discord

## 🚀 Step 1: Discord Developer Portal Setup

### 1.1 Create Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Name it "AI Guessing Game" (or your preferred name)
4. Save the **Application ID** - you'll need this as your `DISCORD_CLIENT_ID`

### 1.2 Configure OAuth2

1. Go to **OAuth2** → **General**
2. Add your redirect URLs:
   - `https://yourdomain.com` (your production URL)
   - `https://localhost:3000` (for local testing, if Discord supports it)

### 1.3 Enable Activities (Updated Instructions)

**Note**: Discord Activities are currently in beta and may require special access.

**Current Process (as of 2024):**

1. In your Discord Application, look for **Activities** in the left sidebar
   - If you don't see "Activities", it may not be available yet for your account
   - Discord is gradually rolling out Activities to developers

2. **If Activities is available:**
   - Click "Activities"
   - Click "Create Activity" or "New Activity"
   - Fill in the details:
     - **Name**: AI Guessing Game
     - **Description**: Can you tell the difference between AI and human writing?
     - **Target URL**: `https://your-vercel-app.vercel.app` (your deployed URL)
     - **Supported Platforms**: Desktop, Mobile
     - **Age Rating**: Everyone

3. **If Activities is NOT available:**
   - Your app will still work as a web application
   - Discord Activities are being rolled out gradually
   - You can apply for access through Discord's developer community
   - Monitor Discord's developer announcements for updates

**Alternative for Testing:**
- You can test the Discord integration by manually opening your app in an iframe
- The Discord detection will work when properly embedded

### 1.4 Upload Assets (Optional)

1. Go to **Rich Presence** → **Art Assets**
2. Upload images for:
   - `game-logo`: Main game logo (1024x1024)
   - `playing`: Icon for when playing (512x512)
   - `completed`: Icon for game complete (512x512)
   - `waiting`: Icon for waiting to start (512x512)

## 🔧 Step 2: Environment Configuration

### 2.1 Create Environment File

Create a `.env` file in your project root:

```bash
# Copy from .env.example
cp .env.example .env
```

### 2.2 Configure Environment Variables

Edit your `.env` file:

```bash
# Frontend Environment Variables
REACT_APP_API_URL=https://your-api-domain.com
REACT_APP_DISCORD_CLIENT_ID=your_discord_application_id_here

# Discord Activity Configuration
REACT_APP_DISCORD_ACTIVITY_NAME=AI Guessing Game
REACT_APP_DISCORD_ACTIVITY_DESCRIPTION=Can you tell the difference between AI and human writing?
```

## 🌐 Step 3: Deployment

### 3.1 Deploy Your Application

Deploy both your frontend and backend to HTTPS-enabled hosting:

**Frontend Options:**
- Vercel (recommended for React apps)
- Netlify
- GitHub Pages (with custom domain)
- Railway
- Heroku

**Backend Options:**
- Railway (recommended)
- Heroku
- DigitalOcean App Platform
- AWS/GCP/Azure

### 3.2 Update Discord Activity URL

1. Return to Discord Developer Portal
2. Go to **Activities**
3. Update the **Target URL** to your deployed frontend URL
4. Save changes

### 3.3 Configure CORS and Headers

Ensure your backend allows Discord domains in CORS settings:

```javascript
// In your server CORS configuration
const corsOptions = {
  origin: [
    'http://localhost:3000',
    'https://yourdomain.com',
    'https://discord.com',
    'https://*.discord.com',
    'https://*.discordapp.com'
  ],
  credentials: true
};
```

### 3.4 Configure Frame Ancestors (Production)

For production deployment, you need to set the `frame-ancestors` CSP header via your web server or hosting platform:

**Vercel (vercel.json):**
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "frame-ancestors 'self' https://discord.com https://*.discord.com https://*.discordapp.com"
        }
      ]
    }
  ]
}
```

**Netlify (_headers file):**
```
/*
  Content-Security-Policy: frame-ancestors 'self' https://discord.com https://*.discord.com https://*.discordapp.com
```

**Apache (.htaccess):**
```apache
Header always set Content-Security-Policy "frame-ancestors 'self' https://discord.com https://*.discord.com https://*.discordapp.com"
```

**Nginx:**
```nginx
add_header Content-Security-Policy "frame-ancestors 'self' https://discord.com https://*.discord.com https://*.discordapp.com" always;
```

## 🧪 Step 4: Testing

### 4.1 Local Testing

1. Start your development servers:
   ```bash
   npm run dev
   ```

2. Test normal web functionality:
   - Visit `http://localhost:3000`
   - Verify the game works normally
   - Check that no Discord-specific UI appears

### 4.2 Discord Testing

1. **Enable Developer Mode** in Discord:
   - User Settings → Advanced → Developer Mode

2. **Test in Discord**:
   - Go to a Discord server where you have permissions
   - Use the activity (method depends on Discord's current testing process)
   - Verify Discord integration features work

### 4.3 Production Testing

1. Deploy to production
2. Test both web and Discord versions
3. Verify all features work correctly

## 🎮 Step 5: Discord Activity Features

### 5.1 What's Included

Your app now includes:

- **Automatic Discord Detection**: Only activates Discord features when running in Discord
- **User Integration**: Shows Discord username when playing in Discord
- **Activity Status**: Updates Discord activity status based on game state
- **Session Management**: Uses Discord user ID for consistent sessions
- **Responsive Design**: Works in Discord's iframe constraints

### 5.2 Discord-Specific UI

When running in Discord, users will see:
- Discord username in the header
- Activity status updates in Discord
- Seamless integration with Discord's UI

### 5.3 Web Compatibility

When running as a normal web app:
- No Discord-specific UI elements
- Uses localStorage for session management
- Full functionality preserved

## 🔍 Step 6: Verification & Submission

### 6.1 Activity Review

1. Test thoroughly in Discord
2. Ensure compliance with Discord's Activity Guidelines
3. Submit for review if required

### 6.2 Distribution

Once approved:
- Users can access your activity through Discord
- Share your activity with Discord communities
- Monitor usage through Discord Developer Portal

## 🛠️ Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure your backend allows Discord domains
2. **HTTPS Required**: Discord Activities must use HTTPS
3. **CSP Issues**: Check Content Security Policy in index.html
4. **SDK Errors**: Verify Discord Client ID is correct

### Debug Mode

Add debug logging to see Discord integration status:

```javascript
// In browser console
localStorage.setItem('discord-debug', 'true');
```

### Support

- Discord Developer Documentation
- Discord Developer Community
- Your application logs

## 📚 Additional Resources

- [Discord Activities Documentation](https://discord.com/developers/docs/activities/overview)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord Activities Examples](https://github.com/discord/embedded-app-sdk)

## 🎉 Success!

Your AI Guessing Game is now ready to be played as a Discord Activity while maintaining full web functionality!

Users can:
- Play directly in Discord channels
- See their Discord username
- Have their activity status updated
- Enjoy the same great game experience

The integration is seamless and doesn't affect your normal web users at all.