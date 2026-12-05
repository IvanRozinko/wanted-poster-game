import { SAMPLE_PRODUCTS } from './art.js';
import { COINS_PER_WIN, SLOT_COUNT, STARTING_BALANCE, TIMING } from './config.js';
import { drawReward } from './rewardApi.js';
import { ScratchCard } from './scratchCard.js';
import { sound, vibrate } from './sound.js';
import * as ui from './ui.js';

/**
 * Game controller: owns the state and the round flow.
 *
 *   SCRATCHING → (all badges uncovered) → REVEALED → (short pause) → RESULT → next round
 */

const Phase = Object.freeze({
  SCRATCHING: 'scratching',
  REVEALED: 'revealed',
  RESULT: 'result',
});

const state = {
  phase: Phase.SCRATCHING,
  /** Increases every round, so timers scheduled in an earlier round can tell they're stale. */
  roundId: 0,
  product: SAMPLE_PRODUCTS[0],
  /** Last sample product shown, to fall back to when an uploaded photo can't be read. */
  lastSampleProduct: SAMPLE_PRODUCTS[0],
  /** @type {import('./rewardApi.js').RewardOutcome | null} */
  outcome: null,
  revealedSlots: new Set(),
  balance: STARTING_BALANCE,
};

const scratchCard = new ScratchCard(ui.elements.dustCanvas, ui.getSlotElements, {
  onScratch: () => sound.scratch(),
  onSlotUncovered: (index) => revealSlot(index),
});

// ---- round flow ----

/** setTimeout that does nothing if a new round has started in the meantime. */
function scheduleInThisRound(callback, delayMs) {
  const scheduledInRound = state.roundId;
  setTimeout(() => {
    if (scheduledInRound === state.roundId) callback();
  }, delayMs);
}

function greetMember() {
  ui.setHostMessage(`Thanks for reviewing ${state.product.name}! Scratch the dust off your bounty.`);
}

function startRound() {
  state.roundId += 1;

  // In the app the outcome arrives with the activity result, before the poster shows.
  state.outcome = drawReward({ force: ui.elements.outcomeSelect.value || null });
  state.revealedSlots.clear();
  state.phase = Phase.SCRATCHING;

  ui.hideResult();
  ui.renderProduct(state.product);
  ui.renderSlots(state.outcome.slots);
  ui.setMuffinMood('idle');
  ui.setRevealAllVisible(true);
  greetMember();

  // Wait a frame so the badge row has its final size before the dust is painted.
  requestAnimationFrame(() => scratchCard.reset());
}

function revealSlot(index) {
  if (state.phase !== Phase.SCRATCHING || state.revealedSlots.has(index)) return;

  state.revealedSlots.add(index);
  scratchCard.uncoverSlot(index);
  ui.popSlot(index);
  sound.reveal(state.revealedSlots.size);
  vibrate(15);

  commentOnProgress();

  if (state.revealedSlots.size === SLOT_COUNT) finishRound();
}

/** Miss Kiss reacts to what's been uncovered so far, which builds tension before the last badge. */
function commentOnProgress() {
  if (state.revealedSlots.size !== 2) return;

  const [first, second] = [...state.revealedSlots].map((index) => state.outcome.slots[index]);
  ui.setHostMessage(first === second ? 'Two alike… one more to go!' : 'Keep scratching, partner.');
}

function finishRound() {
  state.phase = Phase.REVEALED;
  scratchCard.disable();
  scratchCard.clearAll();
  ui.setRevealAllVisible(false);

  const isWin = Boolean(state.outcome.winningSymbol);
  if (isWin) {
    ui.highlightWinningSlots();
    ui.setMuffinMood('happy');
    ui.setHostMessage('Three of a kind! That bounty is yours.');
    sound.win();
    vibrate([30, 40, 60]);
  } else {
    ui.setHostMessage('No match this time. Every review brings a new poster.');
    sound.miss();
  }

  const delay = isWin ? TIMING.resultDelayAfterWinMs : TIMING.resultDelayAfterMissMs;
  scheduleInThisRound(showResult, delay);
}

function showResult() {
  state.phase = Phase.RESULT;
  ui.showResult(state.outcome, state.product.name);
  if (state.outcome.winningSymbol) payOut(state.outcome.payout);
}

/** Add the payout to the balance coin by coin, so the number grows as the coins land. */
function payOut(total) {
  ui.flyCoinsToBalance(COINS_PER_WIN, (landedIndex, coinCount) => {
    const paidSoFar = Math.round((total * (landedIndex + 1)) / coinCount);
    const paidBefore = Math.round((total * landedIndex) / coinCount);
    state.balance += paidSoFar - paidBefore;
    ui.setBalance(state.balance, { bump: true });
    sound.coin(landedIndex);
  });
}

function revealAllSlots() {
  sound.unlock();
  for (let index = 0; index < SLOT_COUNT; index++) {
    scheduleInThisRound(() => revealSlot(index), index * TIMING.revealAllStepMs);
  }
}

/** Demo loop: cycle to the next sample product, as if the member scanned something else. */
function nextSampleProduct() {
  if (state.product.isPhoto) return;
  const currentIndex = SAMPLE_PRODUCTS.indexOf(state.product);
  useSampleProduct(SAMPLE_PRODUCTS[(currentIndex + 1) % SAMPLE_PRODUCTS.length]);
}

// ---- reviewer controls (demo only) ----

/** Free the memory held by an uploaded photo once it's no longer on the poster. */
function releasePhoto() {
  if (state.product.isPhoto) URL.revokeObjectURL(state.product.imageSrc);
}

function useSampleProduct(product) {
  releasePhoto();
  state.product = product;
  state.lastSampleProduct = product;
  ui.markActiveProduct(product.id);
}

function chooseProduct(productId) {
  if (productId === 'photo') {
    ui.elements.photoInput.click();
    return;
  }
  useSampleProduct(SAMPLE_PRODUCTS.find((product) => product.id === productId));
  ui.setPhotoError('');
  startRound();
}

function usePhoto(file) {
  releasePhoto();
  state.product = {
    id: 'photo',
    name: ui.elements.photoNameInput.value.trim() || 'Your product',
    imageSrc: URL.createObjectURL(file),
    isPhoto: true,
  };
  ui.markActiveProduct('photo');
  ui.setPhotoError('');
  startRound();
}

/** The browser couldn't decode the uploaded file (for example HEIC on desktop): go back to a sample. */
function handlePortraitError() {
  if (!state.product.isPhoto) return;
  useSampleProduct(state.lastSampleProduct);
  ui.setPhotoError("This browser can't show that image. Try a JPEG or PNG.");
  startRound();
}

function renamePhoto() {
  if (!state.product.isPhoto) return;
  state.product.name = ui.elements.photoNameInput.value.trim() || 'Your product';
  ui.renderProduct(state.product);
  if (state.phase === Phase.SCRATCHING) greetMember();
}

// ---- wiring ----

function bindEvents() {
  const { elements } = ui;

  elements.revealAllButton.addEventListener('click', revealAllSlots);
  elements.nextButton.addEventListener('click', () => {
    nextSampleProduct();
    startRound();
  });

  elements.muteButton.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    elements.muteButton.textContent = sound.muted ? '✕' : '♪';
    elements.muteButton.setAttribute('aria-label', sound.muted ? 'Sound off' : 'Sound on');
  });

  elements.productPicker.addEventListener('click', (event) => {
    const button = event.target.closest('.product-option');
    if (button) chooseProduct(button.dataset.productId);
  });

  elements.photoInput.addEventListener('change', (event) => {
    const [file] = event.target.files;
    if (file) usePhoto(file);
    event.target.value = '';
  });

  elements.photoNameInput.addEventListener('input', renamePhoto);
  elements.portraitImage.addEventListener('error', handlePortraitError);
  elements.newPosterButton.addEventListener('click', startRound);

  // The dust's "SCRATCH THE DUST" label uses the Rye web font; repaint once it has loaded.
  document.fonts?.ready.then(() => scratchCard.repaint());
}

ui.renderStaticParts();
ui.renderOdds();
ui.renderProductPicker(SAMPLE_PRODUCTS);
ui.markActiveProduct(state.product.id);
ui.setBalance(state.balance);
bindEvents();
startRound();
