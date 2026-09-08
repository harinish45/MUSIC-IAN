# Product Requirements Document (PRD)

## Project: MUSIC-IAN Algorithmic Audio & Music Theory Lab

### 1. Vision & Purpose
A computational music engine enabling developers, composers, and AI tools to analyze musical structures, compose algorithmic motifs, and generate valid Standard MIDI Files (SMF) without external binary bloat.

### 2. Functional Requirements
- **FR-1: Equal Temperament Mathematics**
  - Bidirectional mapping between MIDI integers (0–127) and Hertz ($A_4 = 440 \text{ Hz}$).
  - Note pitch formatting with octave calculation ($C_4 = 60$).
- **FR-2: Modal Scale Calculation**
  - Interval math for Major, Minor, Dorian, Pentatonics, and Blues scales.
  - Multi-octave bounds clamping ($0 \leq \text{note} \leq 127$).
- **FR-3: Harmonic Chord Construction**
  - Interval formulas for triads, suspended chords, and 7th chords.
  - Progression templates for common harmonic movements.
- **FR-4: Markov Algorithmic Composer**
  - Probabilistic stepwise melodic contour generation.
  - Duration and dynamic velocity variation.
- **FR-5: SMF Binary Serialization**
  - Pure Type 0 MIDI binary generation with VLQ delta-times, note-on/note-off, and tempo meta-events.

### 3. Non-Functional Requirements
- **NFR-1: Zero Runtime Dependencies:** Standard Node.js buffers and math functions only.
- **NFR-2: Performance:** Sub-millisecond generation for 128-bar MIDI streams.
- **NFR-3: Code Coverage:** 100% test pass rate on Node.js test runner.
