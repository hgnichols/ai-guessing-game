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
    // Try to use Discord SDK's fetch if available
    const discordSdk = (window as any).discordSdk;
    if (discordSdk && discordSdk.commands && discordSdk.commands.getInstanceConnectedParticipants) {
      // Discord SDK is available, but we need to use a different approach
      // For now, fall back to regular fetch and let Discord handle CSP
      console.log('Discord environment detected, attempting API call:', url);
    }
    
    // Use regular fetch - Discord should handle this through URL mappings
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch (error) {
    console.error('Discord API call failed:', error);
    throw error;
  }
};