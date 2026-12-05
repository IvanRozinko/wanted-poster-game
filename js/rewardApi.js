import { REWARD_TIERS, SLOT_COUNT } from './config.js';

/**
 * @typedef {object} RewardOutcome
 * @property {string | null} winningSymbol  Symbol shown on all three badges, or null on a miss.
 * @property {string | null} label          Human name of the winning tier.
 * @property {number} payout                Nuggets won (0 on a miss).
 * @property {string[]} slots               Symbol under each badge, left to right.
 */

/**
 * Mock of the server endpoint `POST /activities/:activityId/reward-draw`.
 *
 * In production the server draws and stores the outcome before the poster is
 * shown, and the client only animates the reveal. Editing the client can't
 * change what the server has already recorded.
 *
 * @param {{ force?: 'win' | 'lose' | null }} [options]
 *   Reviewer override for the demo. It doesn't exist in the member app.
 * @returns {RewardOutcome}
 */
export function drawReward({ force = null } = {}) {
  const tier = force === 'lose' ? null : pickTier({ mustWin: force === 'win' });

  if (tier) {
    return {
      winningSymbol: tier.symbol,
      label: tier.label,
      payout: tier.payout,
      slots: Array(SLOT_COUNT).fill(tier.symbol),
    };
  }

  return { winningSymbol: null, label: null, payout: 0, slots: randomLosingSlots() };
}

/** Weighted pick over the tiers. With `mustWin`, the roll stays inside the winning range. */
function pickTier({ mustWin }) {
  const totalWinChance = REWARD_TIERS.reduce((sum, tier) => sum + tier.chance, 0);
  let roll = Math.random() * (mustWin ? totalWinChance : 1);

  for (const tier of REWARD_TIERS) {
    if (roll < tier.chance) return tier;
    roll -= tier.chance;
  }
  return null;
}

/** Any combination of symbols except three of a kind. */
function randomLosingSlots() {
  const symbols = REWARD_TIERS.map((tier) => tier.symbol);
  const randomSymbol = () => symbols[Math.floor(Math.random() * symbols.length)];

  let slots;
  do {
    slots = Array.from({ length: SLOT_COUNT }, randomSymbol);
  } while (slots.every((symbol) => symbol === slots[0]));

  return slots;
}
