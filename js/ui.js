import { SYMBOL_ART } from './art.js';
import { REWARD_TIERS, TIMING } from './config.js';

/**
 * Everything that touches the DOM. No game rules live here: main.js decides,
 * this module shows.
 */

const byId = (id) => document.getElementById(id);

export const elements = {
  phone: byId('phone'),
  balancePill: byId('balance-pill'),
  balanceValue: byId('balance-value'),
  balanceIcon: byId('balance-icon'),
  muteButton: byId('mute-button'),
  portrait: byId('portrait'),
  portraitImage: byId('portrait-image'),
  productName: byId('product-name'),
  slotRow: byId('slot-row'),
  dustCanvas: byId('dust-canvas'),
  paytable: byId('paytable'),
  hostMessage: byId('host-message'),
  muffin: byId('muffin'),
  revealAllButton: byId('reveal-all-button'),
  resultOverlay: byId('result-overlay'),
  resultCard: byId('result-card'),
  resultImage: byId('result-image'),
  resultTitle: byId('result-title'),
  resultAmount: byId('result-amount'),
  resultText: byId('result-text'),
  nextButton: byId('next-button'),
  productPicker: byId('product-picker'),
  photoInput: byId('photo-input'),
  photoNameInput: byId('photo-name-input'),
  photoError: byId('photo-error'),
  oddsLine: byId('odds-line'),
  outcomeSelect: byId('outcome-select'),
  newPosterButton: byId('new-poster-button'),
};

const CHARACTER_IMAGES = {
  muffinIdle: 'characters/muffin_static_default_idle.png',
  muffinHappy: 'characters/muffin_static_happy.png',
  mortWin: 'characters/mort_static_jumping_with_nuggets.png',
  mortMiss: 'characters/mort_static_sad.png',
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- static parts ----

export function renderStaticParts() {
  elements.balanceIcon.innerHTML = SYMBOL_ART.nugget;
  elements.paytable.innerHTML = REWARD_TIERS.map(
    (tier) => `<span>3×${SYMBOL_ART[tier.symbol]}= ${tier.payout}</span>`,
  ).join('');
}

// ---- poster ----

/**
 * Put the scanned product on the poster. Packshots are fitted inside the frame,
 * photos are cropped to fill it; CSS then tones both like an old print.
 */
export function renderProduct(product) {
  elements.portraitImage.src = product.imageSrc;
  elements.portraitImage.alt = product.name;
  elements.productName.textContent = product.name;
  elements.portrait.classList.toggle('is-photo', product.isPhoto);
}

export function renderSlots(symbols) {
  getSlotElements().forEach((slot, index) => {
    slot.className = 'slot';
    slot.innerHTML = SYMBOL_ART[symbols[index]];
  });
}

export function getSlotElements() {
  return [...elements.slotRow.querySelectorAll('.slot')];
}

export function popSlot(index) {
  getSlotElements()[index].classList.add('is-revealed');
}

export function highlightWinningSlots() {
  getSlotElements().forEach((slot) => slot.classList.add('is-winning'));
}

export function setHostMessage(text) {
  elements.hostMessage.textContent = text;
}

export function setMuffinMood(mood) {
  elements.muffin.src = mood === 'happy' ? CHARACTER_IMAGES.muffinHappy : CHARACTER_IMAGES.muffinIdle;
}

export function setRevealAllVisible(visible) {
  elements.revealAllButton.hidden = !visible;
}

// ---- balance ----

export function setBalance(value, { bump = false } = {}) {
  elements.balanceValue.textContent = value;
  if (!bump) return;
  // Restart the bump animation even if it is still running.
  elements.balancePill.classList.remove('is-bumping');
  void elements.balancePill.offsetWidth;
  elements.balancePill.classList.add('is-bumping');
}

// ---- result card ----

/**
 * @param {import('./rewardApi.js').RewardOutcome} outcome
 * @param {string} productName
 */
export function showResult(outcome, productName) {
  const isWin = Boolean(outcome.winningSymbol);

  elements.resultImage.src = isWin ? CHARACTER_IMAGES.mortWin : CHARACTER_IMAGES.mortMiss;
  elements.resultImage.alt = isWin ? 'Mort celebrating' : 'Mort looking sad';
  elements.resultTitle.textContent = isWin ? 'Bounty claimed!' : 'The outlaw got away';
  elements.resultText.textContent = isWin
    ? `3 × ${outcome.label} on ${productName}.`
    : 'No nuggets this time. Scan another product for a fresh poster.';

  elements.resultAmount.innerHTML = isWin ? `+<span id="result-count">0</span>${SYMBOL_ART.nugget}` : '';

  elements.resultOverlay.classList.add('is-open');
  elements.nextButton.focus();

  if (isWin) countUp(byId('result-count'), outcome.payout);
}

export function hideResult() {
  elements.resultOverlay.classList.remove('is-open');
}

function countUp(target, finalValue) {
  const step = Math.max(1, Math.round(finalValue / 25));
  let value = 0;
  const timer = setInterval(() => {
    value = Math.min(finalValue, value + step);
    target.textContent = value;
    if (value >= finalValue) clearInterval(timer);
  }, 40);
}

// ---- coin flight ----

/**
 * Fly nugget coins from the result card into the balance pill.
 * @param {number} count
 * @param {(landedIndex: number, coinCount: number) => void} onCoinLanded  Called once per coin as it arrives.
 */
export async function flyCoinsToBalance(count, onCoinLanded) {
  const reduceMotion = prefersReducedMotion();
  const coinCount = reduceMotion ? 1 : count;

  // Measure only once the card has finished rising, or the coins start below the amount.
  await Promise.allSettled(elements.resultCard.getAnimations().map((animation) => animation.finished));

  // The member already moved on: credit everything without the flight.
  if (!elements.resultOverlay.classList.contains('is-open')) {
    for (let i = 0; i < coinCount; i++) onCoinLanded(i, coinCount);
    return;
  }

  const phoneRect = elements.phone.getBoundingClientRect();
  const fromRect = elements.resultAmount.getBoundingClientRect();
  const toRect = elements.balancePill.getBoundingClientRect();

  const start = { x: fromRect.left - phoneRect.left + fromRect.width / 2 - 13, y: fromRect.top - phoneRect.top };
  const end = { x: toRect.left - phoneRect.left + 6, y: toRect.top - phoneRect.top + 4 };

  for (let i = 0; i < coinCount; i++) {
    const coin = document.createElement('div');
    coin.className = 'flying-coin';
    coin.innerHTML = SYMBOL_ART.nugget;
    elements.phone.appendChild(coin);

    // Burst upwards first, then curve into the balance.
    const peak = { x: start.x + (Math.random() - 0.5) * 200, y: start.y - 60 - Math.random() * 120 };
    const flight = coin.animate(
      [
        { transform: `translate(${start.x}px, ${start.y}px)` },
        { transform: `translate(${peak.x}px, ${peak.y}px) rotate(180deg)`, offset: 0.45 },
        { transform: `translate(${end.x}px, ${end.y}px) scale(0.7)` },
      ],
      {
        duration: reduceMotion ? 10 : TIMING.coinFlightMs + i * 45,
        delay: 150,
        easing: 'cubic-bezier(.3, .7, .4, 1)',
        // Hold the first keyframe during the delay, otherwise the coin sits at the phone's top-left.
        fill: 'backwards',
      },
    );

    flight.onfinish = () => {
      coin.remove();
      onCoinLanded(i, coinCount);
    };
  }
}

// ---- reviewer controls ----

/** Odds line in the reviewer panel, built from config so it can't drift from the real values. */
export function renderOdds() {
  const percent = (chance) => `${Math.round(chance * 1000) / 10}%`;
  const missChance = 1 - REWARD_TIERS.reduce((sum, tier) => sum + tier.chance, 0);
  const tiers = REWARD_TIERS.map((tier) => `3 ${tier.label.toLowerCase()} ${percent(tier.chance)} (${tier.payout})`);
  elements.oddsLine.textContent = `${tiers.join(', ')}, miss ${percent(missChance)}.`;
}

export function setPhotoError(message) {
  elements.photoError.textContent = message;
  elements.photoError.hidden = !message;
}

export function renderProductPicker(products) {
  const productButtons = products.map(
    (product) => `
      <button class="product-option" data-product-id="${product.id}">
        <img src="${product.imageSrc}" alt="">${product.shortName}
      </button>`,
  );
  const photoButton = `<button class="product-option is-upload" data-product-id="photo">Use my photo</button>`;
  elements.productPicker.innerHTML = productButtons.join('') + photoButton;
}

export function markActiveProduct(productId) {
  elements.productPicker.querySelectorAll('.product-option').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.productId === productId);
  });
}
