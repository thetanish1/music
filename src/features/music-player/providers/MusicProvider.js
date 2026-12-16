/**
 * Abstract MusicProvider interface. All UI and store modules interact exclusively with this contract.
 */
export class MusicProvider {
  /** @returns {string} */
  get name() {
    throw new Error('MusicProvider.name must be implemented');
  }

  /** @returns {Promise<{ madeForYou: Object[], topPicks: import('../types/music.js').Track[], newReleases: import('../types/music.js').Album[] }>} */
  async getHome() {
    throw new Error('MusicProvider.getHome() must be implemented');
  }

  /** @returns {Promise<{ genres: Object[], newReleases: import('../types/music.js').Album[], charts: import('../types/music.js').Track[], albums: import('../types/music.js').Album[] }>} */
  async browse() {
    throw new Error('MusicProvider.browse() must be implemented');
  }

  /** @returns {Promise<import('../types/music.js').RadioStation[]>} */
  async getRadioStations() {
    throw new Error('MusicProvider.getRadioStations() must be implemented');
  }

  /** @param {string} query @returns {Promise<{ tracks: import('../types/music.js').Track[], artists: import('../types/music.js').Artist[], albums: import('../types/music.js').Album[] }>} */
  async search(query) {
    throw new Error('MusicProvider.search() must be implemented');
  }

  /** @returns {Promise<import('../types/music.js').Track[]>} */
  async getAllTracks() {
    throw new Error('MusicProvider.getAllTracks() must be implemented');
  }

  /** @param {string} artistId @returns {Promise<{ artist: import('../types/music.js').Artist|null, topTracks: import('../types/music.js').Track[], albums: import('../types/music.js').Album[] }>} */
  async getArtist(artistId) {
    throw new Error('MusicProvider.getArtist() must be implemented');
  }

  /** @param {string} albumId @returns {Promise<{ album: import('../types/music.js').Album|null, tracks: import('../types/music.js').Track[] }>} */
  async getAlbum(albumId) {
    throw new Error('MusicProvider.getAlbum() must be implemented');
  }

  /** @param {import('../types/music.js').Track} track @returns {Promise<string>} */
  async getTrackStream(track) {
    throw new Error('MusicProvider.getTrackStream() must be implemented');
  }

  /** @param {import('../types/music.js').Track} track @returns {Promise<import('../types/music.js').Track[]>} */
  async getSimilarTracks(track) {
    throw new Error('MusicProvider.getSimilarTracks() must be implemented');
  }
}
