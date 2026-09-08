/**
 * Chord Construction & Progression Engine
 */

import { NOTE_NAMES } from './scale.js';

export const CHORD_QUALITIES = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  sus4: [0, 5, 7]
};

/**
 * Builds chord MIDI note numbers
 * @param {string} rootNote e.g., 'C'
 * @param {keyof typeof CHORD_QUALITIES} quality e.g., 'maj', 'min7'
 * @param {number} octave e.g., 4
 * @returns {number[]} Array of MIDI note numbers
 */
export function buildChord(rootNote, quality = 'maj', octave = 4) {
  const rootIndex = NOTE_NAMES.indexOf(rootNote.toUpperCase());
  if (rootIndex === -1) {
    throw new Error(`Invalid root note: ${rootNote}`);
  }
  const intervals = CHORD_QUALITIES[quality];
  if (!intervals) {
    throw new Error(`Unknown chord quality: ${quality}`);
  }

  const baseMidi = (octave + 1) * 12 + rootIndex;
  return intervals.map(interval => baseMidi + interval);
}

/**
 * Common harmonic progression templates
 */
export const PROGRESSIONS = {
  pop_axis: ['I', 'V', 'vi', 'IV'],
  jazz_251: ['ii', 'V', 'I'],
  andalusian: ['i', 'VII', 'VI', 'V'],
  blues_12bar: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V']
};
