/**
 * Game tuning in one place.
 *
 * In production the odds and payouts live on the server. Here they only drive
 * the demo's mock of the reward endpoint (see rewardApi.js).
 */

export const STARTING_BALANCE = 120;

export const SLOT_COUNT = 3;

/**
 * Reward tiers, best first. `chance` is the probability of drawing the tier in a
 * round. Whatever the tiers leave over (here 50%) is a miss.
 */
export const REWARD_TIERS = [
  { symbol: 'bag', label: 'Money bags', payout: 100, chance: 0.02 },
  { symbol: 'star', label: 'Sheriff stars', payout: 25, chance: 0.08 },
  { symbol: 'horseshoe', label: 'Horseshoes', payout: 10, chance: 0.15 },
  { symbol: 'nugget', label: 'Nuggets', payout: 5, chance: 0.25 },
];

/** Share of a badge's dust (0 to 1) that must be scratched off before it reveals itself. */
export const AUTO_REVEAL_THRESHOLD = 0.45;

/** Width of the scratch stroke, in CSS pixels. */
export const SCRATCH_BRUSH_PX = 30;

export const TIMING = {
  revealAllStepMs: 350,
  resultDelayAfterWinMs: 900,
  resultDelayAfterMissMs: 1100,
  coinFlightMs: 900,
};

/** How many nugget coins fly into the balance on a win. */
export const COINS_PER_WIN = 14;
