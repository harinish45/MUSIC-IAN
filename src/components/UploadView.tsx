import { useState, useRef } from 'react';
import { processAudioFile } from '../utils/audioProcessing';
import { saveSong } from '../utils/storage';
import { Upload as UploadIcon, FileAudio, Loader2 } from 'lucide-react';

interface UploadViewProps {
  onUploadComplete: () => void;
}

export default function UploadView({ onUploadComplete }: UploadViewProps) {
  const [status, setStatus] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setStatus('Reading file...');

    try {
      const { notes, duration } = await processAudioFile(file, setStatus);

      setStatus('Saving...');
      await saveSong({
        name: file.name.replace(/\.[^/.]+$/, ""), // remove extension
        duration,
        notes,
        // audioBlob: file // Skip saving audio blob to save IndexedDB space for MVP
      });

      setStatus('Complete!');
      setTimeout(() => {
        onUploadComplete();
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setStatus(`Error: ${err.message || 'Processing failed'}`);
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full text-center p-4">
      {isProcessing ? (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-neutral-800" size={32} />
          <div className="text-sm font-bold uppercase animate-pulse">{status}</div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <FileAudio className="text-neutral-800 opacity-50" size={48} />
          <div className="text-sm">
            <p className="font-bold mb-1">SELECT AUDIO FILE</p>
            <p className="text-[10px] opacity-70">MP3, WAV, OGG</p>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 bg-neutral-800 text-[#8b9e8b] px-4 py-2 rounded font-bold hover:bg-neutral-900 active:scale-95 transition-transform border border-[#5b6a5b]"
          >
            <UploadIcon size={16} /> BROWSE
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="audio/*"
            onChange={handleFileChange}
          />
        </div>
      )}
    </div>
  );
}
