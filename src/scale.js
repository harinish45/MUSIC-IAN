/**
 * Scale and Note Theory Engine
 */

/** @type {readonly string[]} */
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** @type {Record<string, number>} */
const FLAT_ALIASES = {
  DB: 1,
  EB: 3,
  GB: 6,
  AB: 8,
  BB: 10,
  CB: 11,
  FB: 4,
  'E#': 5,
  'B#': 0
};

/** @type {Record<string, readonly number[]>} */
export const SCALE_INTERVALS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  melodic_minor: [0, 2, 3, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic_major: [0, 2, 4, 7, 9],
  pentatonic_minor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  byzantine: [0, 1, 4, 5, 7, 8, 11],
  hungarian_minor: [0, 2, 3, 6, 7, 8, 11]
};

/**
 * Resolves a pitch class name (e.g. 'C', 'F#', 'Bb') to semitone index 0-11
 * @param {string} rootNote
 * @returns {number}
 */
export function resolveRootIndex(rootNote) {
  if (typeof rootNote !== 'string' || rootNote.trim().length === 0) {
    throw new Error(`Invalid root note: ${String(rootNote)}`);
  }
  const normalized = rootNote.trim().toUpperCase();
  const sharpIdx = NOTE_NAMES.indexOf(normalized);
  if (sharpIdx !== -1) {
    return sharpIdx;
  }
  if (Object.prototype.hasOwnProperty.call(FLAT_ALIASES, normalized)) {
    return FLAT_ALIASES[normalized];
  }
  throw new Error(`Invalid root note: ${rootNote}`);
}

/**
 * Converts MIDI note number (0-127) to frequency (Hz) based on A4 = 440 Hz
 * @param {number} midiNote
 * @returns {number} Frequency in Hertz rounded to 2 decimals
 */
export function midiToFrequency(midiNote) {
  if (!Number.isFinite(midiNote) || midiNote < 0 || midiNote > 127) {
    throw new RangeError('MIDI note must be between 0 and 127');
  }
  return Number((440 * Math.pow(2, (midiNote - 69) / 12)).toFixed(2));
}

/**
 * Converts MIDI note number to Pitch name (e.g., 60 -> C4)
 * @param {number} midiNote
 * @returns {string}
 */
export function midiToNoteName(midiNote) {
  if (!Number.isFinite(midiNote) || midiNote < 0 || midiNote > 127) {
    throw new RangeError('MIDI note must be between 0 and 127');
  }
  const clamped = Math.round(midiNote);
  const note = NOTE_NAMES[((clamped % 12) + 12) % 12];
  const octave = Math.floor(clamped / 12) - 1;
  return `${note}${octave}`;
}

/**
 * Converts pitch name (e.g. 'C4', 'A#3', 'Bb4') to MIDI note number (0-127)
 * @param {string} noteName
 * @returns {number}
 */
export function noteNameToMidi(noteName) {
  const match = /^([A-Ga-g][#bB]?)(-?\d+)$/.exec(noteName.trim());
  if (!match) {
    throw new Error(`Invalid pitch name: ${noteName}`);
  }
  const rootIndex = resolveRootIndex(match[1]);
  const octave = Number.parseInt(match[2], 10);
  const midi = (octave + 1) * 12 + rootIndex;
  if (midi < 0 || midi > 127) {
    throw new RangeError('Resulting MIDI note must be between 0 and 127');
  }
  return midi;
}

/**
 * Generates scale pitches across an octave range
 * @param {string} rootNote e.g., 'C', 'F#'
 * @param {string} [scaleType='major']
 * @param {number} [startOctave=4] e.g., 4
 * @param {number} [octaves=1] e.g., 1
 * @returns {number[]} Array of MIDI note numbers
 */
export function getScaleNotes(rootNote, scaleType = 'major', startOctave = 4, octaves = 1) {
  const rootIndex = resolveRootIndex(rootNote);
  const intervals = SCALE_INTERVALS[scaleType];
  if (!intervals) {
    throw new Error(`Unknown scale type: ${scaleType}`);
  }

  const baseMidi = (startOctave + 1) * 12 + rootIndex;
  /** @type {number[]} */
  const result = [];

  for (let o = 0; o < octaves; o++) {
    for (const step of intervals) {
      const note = baseMidi + o * 12 + step;
      if (note >= 0 && note <= 127) {
        result.push(note);
      }
    }
  }

  return result;
}

/**
 * Computes minimum harmonic distance (0..6 steps) on the Circle of Fifths
 * @param {string} noteA
 * @param {string} noteB
 * @returns {number}
 */
export function getCircleOfFifthsDistance(noteA, noteB) {
  const idxA = resolveRootIndex(noteA);
  const idxB = resolveRootIndex(noteB);
  // Position on circle of fifths: index * 7 mod 12
  const posA = (idxA * 7) % 12;
  const posB = (idxB * 7) % 12;
  const diff = Math.abs(posA - posB);
  return Math.min(diff, 12 - diff);
}
