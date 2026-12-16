import { PLAYER_BRAND } from '../constants/branding.js';
import { LocalLibraryProvider } from './LocalLibraryProvider.js';
import { JamendoProvider } from './JamendoProvider.js';

let activeProvider = null;

/**
 * Returns the active MusicProvider implementation (LocalLibraryProvider or feature-flagged JamendoProvider).
 * @returns {import('./MusicProvider.js').MusicProvider}
 */
export function getMusicProvider() {
  if (activeProvider) return activeProvider;

  if (PLAYER_BRAND.enableJamendo && PLAYER_BRAND.jamendoClientId) {
    activeProvider = new JamendoProvider(PLAYER_BRAND.jamendoClientId);
  } else {
    activeProvider = new LocalLibraryProvider();
  }
  return activeProvider;
}

/**
 * Allows tests or future backend adapters to swap the active provider implementation.
 * @param {import('./MusicProvider.js').MusicProvider|null} provider
 */
export function setMusicProvider(provider) {
  activeProvider = provider;
}
