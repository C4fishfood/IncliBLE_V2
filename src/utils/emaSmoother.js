// In utils/emaSmoother.js

// Define your alpha value here as a constant
const SMOOTHING_ALPHA = 0.01;

/**
 * A simple class to manage the state for an Exponential Moving Average filter.
 */
class EmaSmoother {
  /**
   * @param {number} alpha The smoothing factor, a value between 0 and 1.
   */
  constructor(alpha) { // The constructor now accepts any alpha
    this.alpha = alpha;
    this.lastSmoothed = { x: null, y: null, z: null };
  }

  // ... (the rest of the class remains the same) ...
  update(rawX, rawY, rawZ) {
    if (this.lastSmoothed.x === null) {
      this.lastSmoothed = { x: rawX, y: rawY, z: rawZ };
    } else {
      this.lastSmoothed.x = (this.alpha * rawX) + (1 - this.alpha) * this.lastSmoothed.x;
      this.lastSmoothed.y = (this.alpha * rawY) + (1 - this.alpha) * this.lastSmoothed.y;
      this.lastSmoothed.z = (this.alpha * rawZ) + (1 - this.alpha) * this.lastSmoothed.z;
    }
    return this.lastSmoothed;
  }
}

// Now, create the instance using your constant
export const dataSmoother = new EmaSmoother(SMOOTHING_ALPHA);