export const processAudioFile = async (
  file: File,
  onProgress?: (msg: string) => void
): Promise<{ notes: { note: string, startTime: number, duration: number }[], duration: number }> => {
  return new Promise((resolve, reject) => {
    const fileReader = new FileReader();

    fileReader.onload = async (e) => {
      if (!e.target?.result) {
        reject(new Error('Failed to read file'));
        return;
      }

      try {
        if (onProgress) onProgress('Decoding audio...');
        const arrayBuffer = e.target.result as ArrayBuffer;

        // Use Web Audio API for fast decoding
        const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

        const duration = audioBuffer.duration;
        const sampleRate = audioBuffer.sampleRate;

        // Take channel 0 (mono)
        let pcmData = audioBuffer.getChannelData(0);

        // MVP Limitation: Process max 60 seconds to prevent OOM
        const maxDuration = 60; // seconds
        if (duration > maxDuration) {
           if (onProgress) onProgress(`Trimming to first ${maxDuration} seconds...`);
           const maxSamples = Math.floor(sampleRate * maxDuration);
           pcmData = pcmData.slice(0, maxSamples);
        }

        if (onProgress) onProgress('Analyzing pitch (this may take a moment)...');

        // Send to worker
        const worker = new Worker(new URL('../workers/pitchWorker.ts', import.meta.url), { type: 'module' });

        worker.onmessage = (ev) => {
           if (ev.data.type === 'error') {
               reject(new Error(ev.data.error));
           } else {
               resolve({ notes: ev.data.notes, duration: Math.min(duration, maxDuration) });
           }
           worker.terminate();
        };

        worker.postMessage({ pcmData, sampleRate });

      } catch (err) {
        reject(err);
      }
    };

    fileReader.onerror = (err) => reject(err);
    fileReader.readAsArrayBuffer(file);
  });
};
