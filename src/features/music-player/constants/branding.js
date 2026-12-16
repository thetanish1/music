// Configurable Player Branding & Env Flags (no secrets hardcoded)
const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

export const PLAYER_BRAND = {
  appName: env.VITE_MUSIC_APP_NAME || 'Music',
  defaultAccent: '#fa243c',
  defaultDarkAccent: '#fa2d48',
  defaultLanguage: 'en',
  enableJamendo: String(env.VITE_ENABLE_JAMENDO || 'false').toLowerCase() === 'true',
  jamendoClientId: env.VITE_JAMENDO_CLIENT_ID || '',
  storagePrefix: 'mp_apple_v1'
};
