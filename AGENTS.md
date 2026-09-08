# AGENTS & Autonomous Tool Conventions

## Project Rules & Architecture Invariants

1. **Zero External Runtime Dependencies:**
   - All core music calculations, pitch arrays, and MIDI binary buffers must remain zero-dependency.
   - Do NOT introduce heavy C++ or binary audio packages like `node-midi` or `ffmpeg` unless explicitly isolated in optional plugins.

2. **Mathematical Accuracy:**
   - MIDI pitch bounds must always stay clamped between 0 and 127.
   - Frequency values must strictly conform to equal temperament $f = 440 \times 2^{(d-69)/12}$.

3. **Testing Protocol:**
   - Run `npm test` (`node --test tests/*.test.js`) before committing.
   - Every new theory function or generator must have corresponding test coverage.
