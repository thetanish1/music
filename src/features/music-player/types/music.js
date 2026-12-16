/**
 * @typedef {Object} Track
 * @property {string} id
 * @property {string} title
 * @property {string} artist
 * @property {string} artistId
 * @property {string} album
 * @property {string} albumId
 * @property {number} duration Duration in seconds
 * @property {string} genre
 * @property {string} artwork
 * @property {string} audioUrl
 * @property {string} [accentColor]
 * @property {string} [year]
 * @property {number} [trackNumber]
 * @property {string|null} [lrcLyrics]
 * @property {string|null} [plainLyrics]
 * @property {number} [addedAt]
 */

/**
 * @typedef {Object} Album
 * @property {string} id
 * @property {string} title
 * @property {string} artist
 * @property {string} artistId
 * @property {string} artwork
 * @property {string} genre
 * @property {string} year
 * @property {string} [editorialNote]
 * @property {string} [accentColor]
 */

/**
 * @typedef {Object} Artist
 * @property {string} id
 * @property {string} name
 * @property {string} artwork
 * @property {string} genre
 * @property {string} bio
 * @property {string} [accentColor]
 */

/**
 * @typedef {Object} Playlist
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string[]} trackIds
 * @property {number} createdAt
 * @property {number} updatedAt
 * @property {boolean} [isSmart]
 * @property {string} [smartType]
 */

/**
 * @typedef {Object} RadioStation
 * @property {string} id
 * @property {string} title
 * @property {string} subtitle
 * @property {string} genre
 * @property {string} artwork
 * @property {string} accentColor
 * @property {string[]} trackIds
 */

/**
 * @typedef {Object} LrcLine
 * @property {number} time Start time in seconds
 * @property {string} text
 */

/**
 * @typedef {Object} LyricsData
 * @property {'synced'|'plain'|'none'} mode
 * @property {LrcLine[]} lines
 */

/**
 * @typedef {Object} PlayerSettings
 * @property {'system'|'light'|'dark'} theme
 * @property {'artwork'|'brand'} accentMode
 * @property {number} crossfadeSeconds 0-12
 * @property {boolean} normalisation
 * @property {string} eqPreset
 * @property {number[]} eqBands 10 bands (-12 to +12 dB)
 * @property {'high'|'lossless'|'data-saver'} quality
 * @property {string} language
 * @property {boolean} reduceMotion
 * @property {boolean} visualizerEnabled
 */

export {};
