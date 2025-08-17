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
    
    // Fallback to regular fetch
    console.log('⚠️ Discord SDK not fully available, using regular fetch');
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch (error) {
    console.error('❌ Discord API call failed:', {
      url,
      error: error,
      message: error instanceof Error ? error.message : String(error)
    });
    throw error;
  }
};