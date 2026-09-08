/**
 * Scale and Note Theory Engine
 */

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const SCALE_INTERVALS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  pentatonic_major: [0, 2, 4, 7, 9],
  pentatonic_minor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10]
};

/**
 * Converts MIDI note number (0-127) to frequency (Hz) based on A4 = 440 Hz
 * @param {number} midiNote 
 * @returns {number} Frequency in Hertz rounded to 2 decimals
 */
export function midiToFrequency(midiNote) {
  if (midiNote < 0 || midiNote > 127) {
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
  if (midiNote < 0 || midiNote > 127) {
    throw new RangeError('MIDI note must be between 0 and 127');
  }
  const note = NOTE_NAMES[midiNote % 12];
  const octave = Math.floor(midiNote / 12) - 1;
  return `${note}${octave}`;
}

/**
 * Generates scale pitches across an octave range
 * @param {string} rootNote e.g., 'C', 'F#'
 * @param {keyof typeof SCALE_INTERVALS} scaleType 
 * @param {number} startOctave e.g., 4
 * @param {number} octaves e.g., 1
 * @returns {number[]} Array of MIDI note numbers
 */
export function getScaleNotes(rootNote, scaleType = 'major', startOctave = 4, octaves = 1) {
  const rootIndex = NOTE_NAMES.indexOf(rootNote.toUpperCase());
  if (rootIndex === -1) {
    throw new Error(`Invalid root note: ${rootNote}`);
  }
  const intervals = SCALE_INTERVALS[scaleType];
  if (!intervals) {
    throw new Error(`Unknown scale type: ${scaleType}`);
  }

  const baseMidi = (startOctave + 1) * 12 + rootIndex;
  const result = [];

  for (let o = 0; o < octaves; o++) {
    for (const step of intervals) {
      const note = baseMidi + o * 12 + step;
      if (note <= 127) {
        result.push(note);
      }
    }
  }

  return result;
}
