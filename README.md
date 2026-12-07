<div align="center">

# 🎵 MUSIC-IAN

**AI-Enhanced Music Theory Engine, Algorithmic Composition & Standard MIDI Synthesizer**

[![Live Studio](https://img.shields.io/badge/Live_Studio-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://music-ian.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/Tests-100%25_Passing-brightgreen?style=for-the-badge)](tests/music.test.js)
[![Architecture](https://img.shields.io/badge/MIDI-Type_0_SMF-blueviolet?style=for-the-badge)](src/midi.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

**Live Web Audio + 3D Synthesis Studio:** [https://music-ian.vercel.app](https://music-ian.vercel.app)

</div>

---

## 🌟 Executive Summary

**MUSIC-IAN** is a zero-dependency computational music theory and algorithmic audio generation engine. It provides rigorous mathematical models for equal temperament tuning (A4 = 440 Hz), micro-interval scale transposition, harmonic chord construction, Markovian melody generation, and binary Standard MIDI File (SMF Type 0) serialization directly in Node.js.

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph TheoryEngine ["Music Theory Core"]
        Scales["Scale Intervals (Major, Minor, Pentatonic, Blues)"]
        Chords["Chord Matrices (Triads, 7ths, Suspended, Inversions)"]
        Acoustics["Equal Temperament Frequency Calculator (A4=440Hz)"]
    end

    subgraph AlgorithmicLayer ["Algorithmic Composition"]
        Markov["Markov Melody Generator"]
        Humanizer["Velocity & Micro-Timing Humanizer"]
        Progressions["Harmonic Template Engine"]
    end

    subgraph BinarySerializer ["Binary Encoding (Zero Dependencies)"]
        VLQ["Variable-Length Quantity (VLQ) Encoder"]
        SMFWriter["SMF Type 0 Binary Stream Writer"]
        MIDIOut["Standard MIDI File (.mid) Output"]
    end

    TheoryEngine --> AlgorithmicLayer
    AlgorithmicLayer --> VLQ
    VLQ --> SMFWriter
    SMFWriter --> MIDIOut
```

---

## ✨ Key Capabilities

- **Mathematical Tuning & Frequencies:** Exact logarithmic MIDI-to-frequency conversions ($f = 440 \times 2^{(d-69)/12}$) and bidirectional pitch name resolution (e.g. MIDI 60 $\leftrightarrow$ C4).
- **Scale & Mode Generation:** Comprehensive scale engine supporting Major, Natural Minor, Dorian, Major Pentatonic, Minor Pentatonic, and Blues scales across multiple octaves.
- **Harmonic Chord Construction:** Triads, dominant 7ths, minor 7ths, suspended chords, and standard chord progression templates (`pop_axis`, `jazz_251`, `andalusian`).
- **Markov Algorithmic Composition:** Generates natural melodic contours favoring stepwise motion and configurable rhythm humanization.
- **Zero-Dependency MIDI Binary Serialization:** Writes compliant SMF Type 0 byte streams with `MThd` and `MTrk` chunks directly using Node.js Buffers.

---

## 📂 Repository Structure

```
MUSIC-IAN/
├── src/
│   ├── index.js             # Main laboratory export entry
│   ├── scale.js             # Scales, intervals & frequency equations
│   ├── chords.js            # Chord builder & harmonic progressions
│   ├── melody.js            # Markovian algorithmic melody composer
│   └── midi.js              # Pure SMF Type 0 binary encoder
├── tests/
│   └── music.test.js        # Node.js test runner suite (100% passing)
├── AGENTS.md                # AI pair-programming rules & invariants
├── PRD.md                   # Product Requirements Document
├── TODO.md                  # Actionable engineering tasks
├── package.json             # Package configuration & scripts
└── LICENSE                  # MIT License
```

---

## 🚀 Quick Start

### 1. Installation
```bash
git clone https://github.com/harinish45/MUSIC-IAN.git
cd MUSIC-IAN
npm install
```

### 2. Run Test Suite
```bash
npm test
```

### 3. Usage Example
```javascript
import { MarkovMelodyGenerator, createMIDIFile, midiToFrequency } from './src/index.js';
import fs from 'node:fs';

// 1. Calculate pitch frequency
console.log('Middle C frequency:', midiToFrequency(60)); // 261.63 Hz

// 2. Compose algorithmic melody
const composer = new MarkovMelodyGenerator('A', 'blues');
const sequence = composer.generate(16);

// 3. Serialize to valid MIDI binary file
const midiBuffer = createMIDIFile(sequence);
fs.writeFileSync('output.mid', midiBuffer);
console.log('Saved output.mid successfully!');
```

---

## 🔒 Engineering Standards

- **Zero External Runtime Dependencies:** Core theory, scale math, and binary serialization operate using pure JavaScript / Node.js standard libraries.
- **Autonomous Tool Guidelines:** See [`AGENTS.md`](AGENTS.md) for coding conventions, test requirements, and architecture constraints.

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for details.