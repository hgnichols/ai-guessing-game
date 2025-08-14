// API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export const API_ENDPOINTS = {
  RANDOM_TEXTS: `${API_BASE_URL}/api/text/game/random-texts`,
  HEALTH: `${API_BASE_URL}/health`,
} as const;

export { API_BASE_URL };