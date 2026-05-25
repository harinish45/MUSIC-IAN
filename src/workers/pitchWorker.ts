import { AMDF } from 'pitchfinder';


// A standard set of notes from C2 to C6
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const freqToNote = (freq: number): string => {
  if (!freq || freq <= 0) return '';
  // A4 = 440Hz
  // n = 12 * log2(f / 440)
  // C0 is ~16.35 Hz, A0 is 27.5 Hz
  const midiNote = Math.round(12 * Math.log2(freq / 440)) + 69;
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = NOTE_NAMES[midiNote % 12];
  return `${noteName}${octave}`;
};

self.onmessage = async (e: MessageEvent) => {
  const { pcmData, sampleRate } = e.data;

  if (!pcmData) {
    self.postMessage({ error: 'No PCM data provided' });
    return;
  }

  try {
    // Determine chunk size (e.g. 50ms)
    const chunkSize = Math.floor(sampleRate * 0.05);
    const pitches: { time: number, freq: number, note: string }[] = [];

    // We update pitchfinder instance with actual sample rate
    const detector = AMDF({
      sampleRate: sampleRate,
      minFrequency: 80,
      maxFrequency: 1000
    });

    for (let i = 0; i < pcmData.length; i += chunkSize) {
      const chunk = pcmData.slice(i, i + chunkSize);
      // Ensure chunk is large enough
      if (chunk.length < 512) continue;

      const freq = detector(chunk);
      if (freq && freq > 0) {
         const time = i / sampleRate;
         pitches.push({ time, freq, note: freqToNote(freq) });
      }
    }

    // Quantize and group into distinct events
    const notes: { note: string, startTime: number, duration: number }[] = [];
    let currentNote: { note: string, startTime: number } | null = null;
    let lastTime = 0;

    // Smooth and merge consecutive same-notes
    for (let i = 0; i < pitches.length; i++) {
        const { note, time } = pitches[i];
        if (!currentNote) {
            currentNote = { note, startTime: time };
        } else if (currentNote.note !== note || (time - lastTime > 0.15)) {
            // End of note or gap
            const duration = time - currentNote.startTime;
            if (duration >= 0.05) { // Filter out very tiny blips
                notes.push({ note: currentNote.note, startTime: currentNote.startTime, duration });
            }
            currentNote = { note, startTime: time };
        }
        lastTime = time;
    }

    // Handle last note
    if (currentNote) {
        const duration = lastTime - currentNote.startTime;
        if (duration >= 0.05) {
            notes.push({ note: currentNote.note, startTime: currentNote.startTime, duration });
        }
    }

    self.postMessage({ type: 'success', notes });
  } catch (err: any) {
    self.postMessage({ type: 'error', error: err.message });
  }
};
