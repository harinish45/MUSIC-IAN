/**
 * Algorithmic & Markov Melody Generator
 */

import { getScaleNotes } from './scale.js';

/**
 * @typedef {Object} MelodyNoteEvent
 * @property {number} note
 * @property {number} durationTicks
 * @property {number} velocity
 */

export class MarkovMelodyGenerator {
  /**
   * @param {string} [root='C']
   * @param {string} [scale='pentatonic_minor']
   * @param {number} [startOctave=4]
   * @param {number} [octaves=2]
   */
  constructor(root = 'C', scale = 'pentatonic_minor', startOctave = 4, octaves = 2) {
    /** @type {string} */
    this.root = root;
    /** @type {string} */
    this.scale = scale;
    /** @type {number[]} */
    this.scaleNotes = getScaleNotes(root, scale, startOctave, octaves);
  }

  /**
   * Generates an algorithmic melody sequence
   * @param {number} [length=8]
   * @param {number} [ticksPerQuarter=480]
   * @param {{ stepSpread?: number, rng?: () => number }} [options]
   * @returns {MelodyNoteEvent[]}
   */
  generate(length = 8, ticksPerQuarter = 480, options = {}) {
    /** @type {MelodyNoteEvent[]} */
    const sequence = [];
    if (this.scaleNotes.length === 0 || length <= 0) {
      return sequence;
    }

    const rng = options.rng ?? Math.random;
    const spread = Math.max(1, Math.min(4, Math.trunc(options.stepSpread ?? 2)));
    let currentIndex = Math.floor(this.scaleNotes.length / 2);

    const durations = [ticksPerQuarter / 2, ticksPerQuarter, ticksPerQuarter * 2]; // 8th, quarter, half

    for (let i = 0; i < length; i++) {
      // Stepwise motion preference (-spread .. +spread)
      const step = Math.floor(rng() * (spread * 2 + 1)) - spread;
      currentIndex = Math.max(0, Math.min(this.scaleNotes.length - 1, currentIndex + step));

      const duration = durations[Math.floor(rng() * durations.length)];
      const velocity = 75 + Math.floor(rng() * 35); // Humanization (75..109)

      sequence.push({
        note: this.scaleNotes[currentIndex],
        durationTicks: duration,
        velocity
      });
    }

    return sequence;
  }
}
