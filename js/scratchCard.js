import { AUTO_REVEAL_THRESHOLD, SCRATCH_BRUSH_PX } from './config.js';

const COVERAGE_CHECK_INTERVAL_MS = 110;
/** Check every 16th pixel when measuring coverage: accurate enough, and cheap. */
const COVERAGE_SAMPLE_STEP = 16;
/** A pixel counts as scratched off when its alpha drops below this value (0 to 255). */
const SCRATCHED_ALPHA = 40;
const MAX_PIXEL_RATIO = 2;

/**
 * The dust layer over the bounty badges.
 *
 * It only knows about pixels: it paints the dust, erases it under the pointer and
 * reports when a badge is uncovered enough. It knows nothing about rewards.
 */
export class ScratchCard {
  /**
   * @param {HTMLCanvasElement} canvas  Canvas laid exactly over the badge row.
   * @param {() => HTMLElement[]} getSlotElements  The badges under the dust, left to right.
   * @param {{ onScratch?: () => void, onSlotUncovered?: (index: number) => void }} callbacks
   */
  constructor(canvas, getSlotElements, { onScratch = () => {}, onSlotUncovered = () => {} } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d', { willReadFrequently: true });
    this.getSlotElements = getSlotElements;
    this.onScratch = onScratch;
    this.onSlotUncovered = onSlotUncovered;

    this.enabled = false;
    this.uncoveredSlots = new Set();
    this.isScratching = false;
    this.lastPoint = null;
    this.lastCoverageCheckAt = 0;
    this.pixelRatio = 1;

    this.#bindPointerEvents();
    this.#repaintOnResize();
  }

  /** Cover every badge with fresh dust and accept scratching again. */
  reset() {
    this.uncoveredSlots.clear();
    this.enabled = true;
    this.#paintDust();
  }

  /** Stop accepting scratches (the round is over). */
  disable() {
    this.enabled = false;
    this.isScratching = false;
  }

  /** Blow the remaining dust off one badge. Safe to call more than once. */
  uncoverSlot(index) {
    this.uncoveredSlots.add(index);
    const rect = this.#slotRects()[index];
    this.#eraseCircle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width * 0.62);
  }

  clearAll() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Repaint after a size or font change. Keeps everything already scratched off:
   * the old layer is used as a mask, so new dust only lands where old dust was.
   */
  repaint() {
    if (!this.enabled) return;

    const previousLayer = this.#copyLayer();
    this.#paintDust();

    if (previousLayer) {
      this.context.globalCompositeOperation = 'destination-in';
      this.context.drawImage(previousLayer, 0, 0, this.canvas.width, this.canvas.height);
    }
    this.uncoveredSlots.forEach((index) => this.uncoverSlot(index));
  }

  /** Snapshot of the current dust layer, or null if nothing has been painted yet. */
  #copyLayer() {
    if (!this.canvas.width || !this.canvas.height) return null;
    const copy = document.createElement('canvas');
    copy.width = this.canvas.width;
    copy.height = this.canvas.height;
    copy.getContext('2d').drawImage(this.canvas, 0, 0);
    return copy;
  }

  // ---- drawing ----

  #paintDust() {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
    this.canvas.width = width * this.pixelRatio;
    this.canvas.height = height * this.pixelRatio;

    const ctx = this.context;
    ctx.globalCompositeOperation = 'source-over';

    const sand = ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
    sand.addColorStop(0, '#d9b57a');
    sand.addColorStop(1, '#b98b4e');
    ctx.fillStyle = sand;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.#sprinkleGrain();

    ctx.fillStyle = 'rgba(58, 34, 16, 0.75)';
    ctx.font = `${20 * this.pixelRatio}px Rye, Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH THE DUST', this.canvas.width / 2, this.canvas.height / 2);
  }

  /** Light and dark specks so the dust reads as sand, not a flat block. */
  #sprinkleGrain() {
    const ctx = this.context;
    const speckSize = 2 * this.pixelRatio;
    const speckCount = (this.canvas.width * this.canvas.height) / 90;

    for (let i = 0; i < speckCount; i++) {
      const tone = Math.random() < 0.5 ? '90, 55, 20' : '255, 240, 200';
      ctx.fillStyle = `rgba(${tone}, ${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * this.canvas.width, Math.random() * this.canvas.height, speckSize, speckSize);
    }
  }

  #eraseLine(from, to) {
    const ctx = this.context;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = SCRATCH_BRUSH_PX * this.pixelRatio;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  #eraseCircle(x, y, radius) {
    const ctx = this.context;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- coverage ----

  /** Badge positions in canvas pixels. */
  #slotRects() {
    const canvasRect = this.canvas.getBoundingClientRect();
    return this.getSlotElements().map((slot) => {
      const rect = slot.getBoundingClientRect();
      return {
        x: (rect.left - canvasRect.left) * this.pixelRatio,
        y: (rect.top - canvasRect.top) * this.pixelRatio,
        width: rect.width * this.pixelRatio,
        height: rect.height * this.pixelRatio,
      };
    });
  }

  /** Share of a badge's area (0 to 1) that has been scratched clean. */
  #scratchedShare(rect) {
    const pixels = this.context.getImageData(rect.x, rect.y, Math.max(1, rect.width), Math.max(1, rect.height)).data;
    let sampled = 0;
    let scratched = 0;

    // RGBA: alpha is every 4th byte, so stepping 4 * SAMPLE_STEP samples every SAMPLE_STEP-th pixel.
    for (let i = 3; i < pixels.length; i += 4 * COVERAGE_SAMPLE_STEP) {
      sampled++;
      if (pixels[i] < SCRATCHED_ALPHA) scratched++;
    }
    return scratched / sampled;
  }

  #checkCoverage() {
    this.#slotRects().forEach((rect, index) => {
      if (this.uncoveredSlots.has(index)) return;
      if (this.#scratchedShare(rect) > AUTO_REVEAL_THRESHOLD) this.onSlotUncovered(index);
    });
  }

  // ---- input ----

  #pointFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * this.pixelRatio,
      y: (event.clientY - rect.top) * this.pixelRatio,
    };
  }

  #bindPointerEvents() {
    this.canvas.addEventListener('pointerdown', (event) => {
      if (!this.enabled) return;
      this.isScratching = true;
      this.canvas.setPointerCapture(event.pointerId);
      this.lastPoint = this.#pointFromEvent(event);
      this.#eraseLine(this.lastPoint, { x: this.lastPoint.x + 0.1, y: this.lastPoint.y });
      this.onScratch();
    });

    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.isScratching) return;
      const point = this.#pointFromEvent(event);
      this.#eraseLine(this.lastPoint, point);
      this.lastPoint = point;
      this.onScratch();

      const now = performance.now();
      if (now - this.lastCoverageCheckAt > COVERAGE_CHECK_INTERVAL_MS) {
        this.lastCoverageCheckAt = now;
        this.#checkCoverage();
      }
    });

    const stopScratching = () => {
      if (!this.isScratching) return;
      this.isScratching = false;
      this.#checkCoverage();
    };
    this.canvas.addEventListener('pointerup', stopScratching);
    this.canvas.addEventListener('pointercancel', stopScratching);
  }

  #repaintOnResize() {
    let lastWidth = 0;
    const resizeObserver = new ResizeObserver(() => {
      const { width } = this.canvas.getBoundingClientRect();
      if (width === lastWidth) return;
      lastWidth = width;
      this.repaint();
    });
    resizeObserver.observe(this.canvas);
  }
}
