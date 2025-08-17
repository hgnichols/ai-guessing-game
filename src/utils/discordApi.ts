// Discord-compatible API wrapper
import { DiscordSDK } from '@discord/embedded-app-sdk';

// Check if running in Discord
const isDiscordEnvironment = () => {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.has('frame_id') || urlParams.has('instance_id') || window !== window.parent;
};

// Discord-compatible fetch function
export const discordFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  if (!isDiscordEnvironment()) {
    // Not in Discord, use regular fetch
    return fetch(url, options);
  }

  try {
    console.log('🌐 Discord environment detected, making API call:', url);
    
    // For Discord Activities, we need to use the Discord SDK's fetch method
    // or configure URL mappings in the Discord Developer Portal
    const discordSdk = (window as any).discordSdk;
    
    if (discordSdk && discordSdk.commands && discordSdk.commands.getInstanceConnectedParticipants) {
      console.log('🔗 Using Discord SDK for API call');
      
      // Try to use Discord's proxy system
      // Discord Activities can make requests through Discord's proxy
      // The URL needs to be mapped in Discord Developer Portal
      
      // For now, try the direct approach with proper headers
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Discord-Activity',
          ...options.headers,
        },
        mode: 'cors',
        credentials: 'omit', // Don't send credentials in Discord environment
      });
      
      console.log('✅ Discord API call successful:', response.status);
      return response;
    }
    
    // Discord SDK not fully available - CSP will block direct calls
    console.log('⚠️ Discord SDK not fully available, CSP will block direct API calls');
    console.log('🔄 Attempting workaround using Discord proxy domain...');
    
    // Try to construct a Discord proxy URL
    // Discord Activities get a unique subdomain like: https://1406709741341900921.discordsays.com/
    const urlParams = new URLSearchParams(window.location.search);
    const clientId = process.env.REACT_APP_DISCORD_CLIENT_ID || urlParams.get('client_id');
    
    if (clientId) {
      // Try to use Discord's proxy domain
      const discordProxyBase = `https://${clientId}.discordsays.com`;
      
      // Convert external URL to proxy path
      // https://ai-guessing-game-production.up.railway.app/api/text/game/random-texts
      // becomes: https://1406709741341900921.discordsays.com/api/text/game/random-texts
      const urlObj = new URL(url);
      const proxyUrl = `${discordProxyBase}${urlObj.pathname}${urlObj.search}`;
      
      console.log('🔗 Trying Discord proxy URL:', proxyUrl);
      
      try {
        const response = await fetch(proxyUrl, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Discord-Activity',
            ...options.headers,
          },
          mode: 'cors',
          credentials: 'omit',
        });
        
        console.log('✅ Discord proxy call successful:', response.status);
        return response;
      } catch (proxyError) {
        console.log('❌ Discord proxy failed:', proxyError);
        // Fall through to error handling
      }
    }
    
    // If all else fails, throw a descriptive error
    throw new Error(`Discord CSP blocks direct API calls. Please configure URL mappings in Discord Developer Portal for: ${url}`);
    
  } catch (error) {
    console.error('❌ Discord API call failed:', {
      url,
      error: error,
      message: error instanceof Error ? error.message : String(error),
      solution: 'Configure URL mappings in Discord Developer Portal or use Discord proxy domain'
    });
    throw error;
  }
};