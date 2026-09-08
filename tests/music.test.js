import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  midiToFrequency,
  midiToNoteName,
  getScaleNotes,
  buildChord,
  createMIDIFile,
  MarkovMelodyGenerator
} from '../src/index.js';

describe('MUSIC-IAN Core Engine Tests', () => {
  it('should accurately calculate MIDI pitch frequency (A4 = 440Hz)', () => {
    assert.strictEqual(midiToFrequency(69), 440.00);
    assert.strictEqual(midiToFrequency(60), 261.63); // Middle C
  });

  it('should format MIDI note numbers to pitch names', () => {
    assert.strictEqual(midiToNoteName(60), 'C4');
    assert.strictEqual(midiToNoteName(69), 'A4');
    assert.strictEqual(midiToNoteName(72), 'C5');
  });

  it('should generate major and minor scales correctly', () => {
    const cMajor = getScaleNotes('C', 'major', 4, 1);
    assert.deepStrictEqual(cMajor, [60, 62, 64, 65, 67, 69, 71]);

    const aMinor = getScaleNotes('A', 'minor', 4, 1);
    assert.deepStrictEqual(aMinor, [69, 71, 72, 74, 76, 77, 79]);
  });

  it('should build harmonic chords (triads and 7ths)', () => {
    const cMaj = buildChord('C', 'maj', 4);
    assert.deepStrictEqual(cMaj, [60, 64, 67]); // C - E - G

    const aMin7 = buildChord('A', 'min7', 4);
    assert.deepStrictEqual(aMin7, [69, 72, 76, 79]); // A - C - E - G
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
