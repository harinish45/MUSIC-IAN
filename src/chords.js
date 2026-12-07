/**
 * Chord Construction & Progression Engine
 */

import { NOTE_NAMES, SCALE_INTERVALS, resolveRootIndex } from './scale.js';

/** @type {Record<string, readonly number[]>} */
export const CHORD_QUALITIES = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10]
};

/**
 * Builds chord MIDI note numbers
 * @param {string} rootNote e.g., 'C'
 * @param {string} [quality='maj'] e.g., 'maj', 'min7'
 * @param {number} [octave=4] e.g., 4
 * @returns {number[]} Array of MIDI note numbers
 */
export function buildChord(rootNote, quality = 'maj', octave = 4) {
  const rootIndex = resolveRootIndex(rootNote);
  const intervals = CHORD_QUALITIES[quality];
  if (!intervals) {
    throw new Error(`Unknown chord quality: ${quality}`);
  }

  const baseMidi = (octave + 1) * 12 + rootIndex;
  return intervals
    .map(interval => baseMidi + interval)
    .filter(note => note >= 0 && note <= 127);
}

/**
 * Applies a chord inversion (0 = root, 1 = 1st inversion, 2 = 2nd inversion, etc.)
 * @param {readonly number[]} notes
 * @param {number} [inversion=0]
 * @returns {number[]}
 */
export function invertChord(notes, inversion = 0) {
  if (!Array.isArray(notes) || notes.length === 0) {
    return [];
  }
  const count = notes.length;
  const normalizedInversion = ((Math.trunc(inversion) % count) + count) % count;
  const shifted = notes.slice();
  for (let i = 0; i < normalizedInversion; i++) {
    const lowest = shifted.shift();
    if (lowest !== undefined) {
      const raised = lowest + 12 <= 127 ? lowest + 12 : lowest;
      shifted.push(raised);
    }
  }
  return shifted;
}

/**
 * Common harmonic progression templates
 */
export const PROGRESSIONS = {
  pop_axis: ['I', 'V', 'vi', 'IV'],
  jazz_251: ['ii', 'V', 'I'],
  andalusian: ['i', 'VII', 'VI', 'V'],
  blues_12bar: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V'],
  royal_road: ['IV', 'V', 'iii', 'vi'],
  circle_turnaround: ['vi', 'ii', 'V', 'I']
};

/** @type {Record<string, { degree: number, defaultQuality: string }>} */
const ROMAN_MAP = {
  I: { degree: 0, defaultQuality: 'maj' },
  i: { degree: 0, defaultQuality: 'min' },
  II: { degree: 1, defaultQuality: 'maj' },
  ii: { degree: 1, defaultQuality: 'min' },
  III: { degree: 2, defaultQuality: 'maj' },
  iii: { degree: 2, defaultQuality: 'min' },
  IV: { degree: 3, defaultQuality: 'maj' },
  iv: { degree: 3, defaultQuality: 'min' },
  V: { degree: 4, defaultQuality: 'maj' },
  v: { degree: 4, defaultQuality: 'min' },
  VI: { degree: 5, defaultQuality: 'maj' },
  vi: { degree: 5, defaultQuality: 'min' },
  VII: { degree: 6, defaultQuality: 'maj' },
  vii: { degree: 6, defaultQuality: 'dim' }
};

/**
 * @typedef {Object} ResolvedChord
 * @property {string} roman
 * @property {string} root
 * @property {string} quality
 * @property {string} symbol
 * @property {number[]} notes
 */

/**
 * Resolves a Roman-numeral chord progression in a key & scale into concrete chords
 * @param {string} rootNote
 * @param {keyof typeof PROGRESSIONS | readonly string[]} progression
 * @param {string} [scaleType='major']
 * @param {number} [octave=4]
 * @param {boolean} [useSevenths=false]
 * @param {number} [inversion=0]
 * @returns {ResolvedChord[]}
 */
export function resolveProgression(
  rootNote,
  progression = 'pop_axis',
  scaleType = 'major',
  octave = 4,
  useSevenths = false,
  inversion = 0
) {
  const keyIndex = resolveRootIndex(rootNote);
  const scaleIntervals = SCALE_INTERVALS[scaleType] ?? SCALE_INTERVALS.major;
  const numerals = Array.isArray(progression)
    ? progression
    : (PROGRESSIONS[/** @type {keyof typeof PROGRESSIONS} */ (progression)] ?? PROGRESSIONS.pop_axis);

  return numerals.map(roman => {
    const clean = roman.replace(/7$/, '');
    const entry = ROMAN_MAP[clean] ?? ROMAN_MAP.I;
    const degreeIdx = entry.degree % scaleIntervals.length;
    const semitoneOffset = scaleIntervals[degreeIdx];
    const chordRootIdx = (keyIndex + semitoneOffset) % 12;
    const chordRoot = NOTE_NAMES[chordRootIdx];

    let quality = entry.defaultQuality;
    if (useSevenths || roman.endsWith('7')) {
      if (quality === 'maj') {
        quality = clean === 'V' ? 'dom7' : 'maj7';
      } else if (quality === 'min') {
        quality = 'min7';
      } else if (quality === 'dim') {
        quality = 'm7b5';
      }
    }

    const baseNotes = buildChord(chordRoot, quality, octave);
    const notes = invertChord(baseNotes, inversion);
    return {
      roman,
      root: chordRoot,
      quality,
      symbol: `${chordRoot}${quality === 'maj' ? '' : quality}`,
      notes
    };
  });
}
