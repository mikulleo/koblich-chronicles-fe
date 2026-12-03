// components/home/story-config.ts
//
// Knobs of the home page story, kept in one place.

/**
 * The trade the home page replays. `null` picks one automatically: the best closed
 * long trade of the last months that has charts and a few sells to tell a story with
 * (see `pickCandidates` in use-story-data.ts). Put a trade ID here to pin one.
 */
export const FEATURED_TRADE_ID: number | null = null

/** How far back the automatic pick looks first, in days. */
export const FEATURED_RECENT_DAYS = 120

/** Trading days of price history loaded in front of the entry. */
export const HISTORY_BUFFER_DAYS = 110

/** Charts shown on the wall at the end of the charts chapter. */
export const WALL_CHART_COUNT = 24
