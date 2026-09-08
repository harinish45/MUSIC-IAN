# Engineering Roadmap & AI Pair-Programming Tasks (TODO)

## 📌 Autonomous Vibe-Coding Checklist

### Phase 1: Music Theory Extensions
- [ ] Add support for harmonic minor, melodic minor, and Byzantine / Hungarian minor scales in `src/scale.js`.
- [ ] Implement chord inversion generator (root position, 1st inversion, 2nd inversion) in `src/chords.js`.
- [ ] Add circle of fifths harmonic distance calculator.

### Phase 2: Audio Synthesis & Web Audio API
- [ ] Add `src/synth.js` capable of rendering raw PCM `.wav` buffers using additive oscillator synthesis (Sine, Square, Sawtooth, Triangle).
- [ ] Implement ADSR (Attack, Decay, Sustain, Release) envelope generator.

### Phase 3: MIDI Polyphony & Type 1 SMF
- [ ] Extend `src/midi.js` to support Standard MIDI File Type 1 (multiple tracks: e.g., Bass, Chords, Lead).
- [ ] Add MIDI Pitch Bend, Modulation Wheel, and Program Change (instrument selection) event writers.

### Phase 4: CLI & Interactive Web Visualizer
- [ ] Build a zero-dependency CLI command `npx music-ian generate --scale blues --bars 8 --out solo.mid`.
- [ ] Add browser canvas piano-roll visualizer.
