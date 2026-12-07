import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  getScaleNotes,
  getCircleOfFifthsDistance,
  buildChord,
  invertChord,
  resolveProgression,
  createMIDIFile,
  createMIDIBytes,
  createPolyphonicMIDIBytes,
  MarkovMelodyGenerator
} from '../src/index.js';

describe('MUSIC-IAN Core Engine Tests', () => {
  it('should accurately calculate MIDI pitch frequency (A4 = 440Hz)', () => {
    assert.strictEqual(midiToFrequency(69), 440.00);
    assert.strictEqual(midiToFrequency(60), 261.63); // Middle C
    assert.throws(() => midiToFrequency(-1), RangeError);
    assert.throws(() => midiToFrequency(128), RangeError);
  });

  it('should format MIDI note numbers to pitch names and parse back', () => {
    assert.strictEqual(midiToNoteName(60), 'C4');
    assert.strictEqual(midiToNoteName(69), 'A4');
    assert.strictEqual(midiToNoteName(72), 'C5');
    assert.strictEqual(noteNameToMidi('C4'), 60);
    assert.strictEqual(noteNameToMidi('Bb4'), 70);
    assert.strictEqual(noteNameToMidi('F#3'), 54);
  });

  it('should generate major, minor, and exotic scales correctly', () => {
    const cMajor = getScaleNotes('C', 'major', 4, 1);
    assert.deepStrictEqual(cMajor, [60, 62, 64, 65, 67, 69, 71]);

    const aMinor = getScaleNotes('A', 'minor', 4, 1);
    assert.deepStrictEqual(aMinor, [69, 71, 72, 74, 76, 77, 79]);

    const cHarmonicMinor = getScaleNotes('C', 'harmonic_minor', 4, 1);
    assert.deepStrictEqual(cHarmonicMinor, [60, 62, 63, 65, 67, 68, 71]);

    const cByzantine = getScaleNotes('C', 'byzantine', 4, 1);
    assert.deepStrictEqual(cByzantine, [60, 61, 64, 65, 67, 68, 71]);
  });

  it('should compute Circle of Fifths harmonic distance', () => {
    assert.strictEqual(getCircleOfFifthsDistance('C', 'C'), 0);
    assert.strictEqual(getCircleOfFifthsDistance('C', 'G'), 1);
    assert.strictEqual(getCircleOfFifthsDistance('C', 'F'), 1);
    assert.strictEqual(getCircleOfFifthsDistance('C', 'F#'), 6);
  });

  it('should build harmonic chords, inversions, and progressions', () => {
    const cMaj = buildChord('C', 'maj', 4);
    assert.deepStrictEqual(cMaj, [60, 64, 67]); // C - E - G

    const aMin7 = buildChord('A', 'min7', 4);
    assert.deepStrictEqual(aMin7, [69, 72, 76, 79]); // A - C - E - G

    assert.deepStrictEqual(invertChord(cMaj, 1), [64, 67, 72]);
    assert.deepStrictEqual(invertChord(cMaj, 2), [67, 72, 76]);

    const popC = resolveProgression('C', 'pop_axis', 'major', 4);
    assert.strictEqual(popC.length, 4);
    assert.deepStrictEqual(popC.map(c => c.root), ['C', 'G', 'A', 'F']);
  });

  it('should generate valid SMF Type 0 MIDI binary file with headers', () => {
    const melody = [
      { note: 60, durationTicks: 480, velocity: 90 },
      { note: 64, durationTicks: 480, velocity: 90 },
      { note: 67, durationTicks: 480, velocity: 90 }
    ];
    const midiBuffer = createMIDIFile(melody);

    assert.ok(midiBuffer.length > 20);
    // Check 'MThd' header
    assert.strictEqual(midiBuffer.toString('ascii', 0, 4), 'MThd');
    // Check 'MTrk' chunk
    assert.strictEqual(midiBuffer.toString('ascii', 14, 18), 'MTrk');

    const bytes = createMIDIBytes(melody, 480, 128);
    assert.ok(bytes instanceof Uint8Array);
    assert.strictEqual(String.fromCharCode(...bytes.slice(0, 4)), 'MThd');

    const polyBytes = createPolyphonicMIDIBytes([
      { startTick: 0, durationTicks: 480, note: 60, velocity: 95 },
      { startTick: 0, durationTicks: 480, note: 64, velocity: 95 },
      { startTick: 0, durationTicks: 480, note: 67, velocity: 95 }
    ]);
    assert.strictEqual(String.fromCharCode(...polyBytes.slice(0, 4)), 'MThd');
    assert.strictEqual(String.fromCharCode(...polyBytes.slice(14, 18)), 'MTrk');
  });

  it('should generate algorithmic melodies via Markov chain', () => {
    const generator = new MarkovMelodyGenerator('C', 'pentatonic_minor');
    const melody = generator.generate(12);

    assert.strictEqual(melody.length, 12);
    for (const note of melody) {
      assert.ok(note.note >= 0 && note.note <= 127);
      assert.ok(note.durationTicks > 0);
      assert.ok(note.velocity >= 75 && note.velocity <= 110);
    }
  });
});
