// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

// Debug logging to see what URL is being used
console.log('🔧 API Configuration Debug:');
console.log('- REACT_APP_API_URL env var:', process.env.REACT_APP_API_URL);
console.log('- Final API_BASE_URL:', API_BASE_URL);
console.log('- All env vars:', Object.keys(process.env).filter(key => key.startsWith('REACT_APP')));

export const API_ENDPOINTS = {
  RANDOM_TEXTS: `${API_BASE_URL}/api/text/game/random-texts`,
  HEALTH: `${API_BASE_URL}/health`,
} as const;

export { API_BASE_URL };