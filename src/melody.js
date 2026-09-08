/**
 * Algorithmic & Markov Melody Generator
 */

import { getScaleNotes } from './scale.js';

export class MarkovMelodyGenerator {
  /**
   * @param {string} root 
   * @param {'major'|'minor'|'pentatonic_major'|'pentatonic_minor'|'blues'} scale 
   */
  constructor(root = 'C', scale = 'pentatonic_minor') {
    this.scaleNotes = getScaleNotes(root, scale, 4, 2);
  }

  /**
   * Generates an algorithmic melody sequence
   * @param {number} length 
   * @param {number} ticksPerQuarter 
   * @returns {{ note: number, durationTicks: number, velocity: number }[]}
   */
  generate(length = 8, ticksPerQuarter = 480) {
    const sequence = [];
    let currentIndex = Math.floor(this.scaleNotes.length / 2);

    const durations = [ticksPerQuarter / 2, ticksPerQuarter, ticksPerQuarter * 2]; // 8th, quarter, half

    for (let i = 0; i < length; i++) {
      // Stepwise motion preference (-2, -1, 0, 1, 2)
      const step = Math.floor(Math.random() * 5) - 2;
      currentIndex = Math.max(0, Math.min(this.scaleNotes.length - 1, currentIndex + step));

      const duration = durations[Math.floor(Math.random() * durations.length)];
      const velocity = 75 + Math.floor(Math.random() * 35); // Humanization

      sequence.push({
        note: this.scaleNotes[currentIndex],
        durationTicks: duration,
        velocity
      });
    }

    return sequence;
  }
}
