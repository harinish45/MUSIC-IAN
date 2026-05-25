import { useState, useEffect, useRef, useCallback } from 'react';
import type { SavedSong } from '../utils/storage';
import { Play, Square, ChevronRight, ChevronLeft } from 'lucide-react';
import * as Tone from 'tone';

interface PracticeModeProps {
  song: SavedSong;
  synthRef?: React.MutableRefObject<Tone.PolySynth | null>;
}

export default function PracticeMode({ song }: PracticeModeProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [tempo, setTempo] = useState(1);
  const partRef = useRef<Tone.Part | null>(null);

  const stopPlayback = useCallback(() => {
    if (partRef.current) {
      partRef.current.dispose();
      partRef.current = null;
    }
    Tone.Transport.stop();
    Tone.Transport.cancel();
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [song, stopPlayback]);

  const togglePlayback = async () => {
    await Tone.start();

    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  const startPlayback = () => {
    if (!song.notes || song.notes.length === 0) return;

    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.2, release: 1.2 }
    }).toDestination();

    const filter = new Tone.Filter(2000, "lowpass").toDestination();
    synth.connect(filter);

    const validNotes = song.notes.filter(n => n.note && n.duration > 0);

    if (validNotes.length === 0) {
      setIsPlaying(false);
      return;
    }

    const startTimeOffset = validNotes[currentIndex].startTime;

    const events = validNotes.slice(currentIndex).map((n, i) => ({
      time: (n.startTime - startTimeOffset) / tempo,
      note: n.note,
      duration: n.duration / tempo,
      index: currentIndex + i
    }));

    partRef.current = new Tone.Part((time, event) => {
      synth.triggerAttackRelease(event.note, event.duration, time);
      Tone.Draw.schedule(() => {
        setCurrentIndex(event.index);
      }, time);
    }, events);

    partRef.current.start(Tone.now());
    Tone.Transport.start();

    setIsPlaying(true);

    const totalDuration = events[events.length - 1].time + events[events.length - 1].duration;
    Tone.Transport.scheduleOnce(() => {
      stopPlayback();
    }, `+${totalDuration}`);
  };

  const handleNext = () => {
    if (currentIndex < song.notes.length - 1) setCurrentIndex(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
  };

  const currentNote = song.notes[currentIndex];

  return (
    <div className="flex flex-col h-full w-full">
      <div className="font-bold border-b border-[#5b6a5b] pb-1 mb-2 truncate">
        {song.name}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative">
        <div className="text-[10px] absolute top-0 right-0">Note: {currentIndex + 1}/{song.notes.length}</div>

        <div className="text-4xl font-bold mb-4 tracking-widest bg-[#9cae9c] px-6 py-2 rounded shadow-inner border border-[#6b7a6b]">
          {currentNote ? currentNote.note.replace(/\d/, '') : '--'}
          <span className="text-lg ml-1 opacity-50">{currentNote ? currentNote.note.replace(/[^\d]/g, '') : ''}</span>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={handlePrev} className="p-2 bg-[#6b7a6b] rounded hover:bg-[#5b6a5b] active:scale-95" disabled={isPlaying}>
            <ChevronLeft size={20} />
          </button>

          <button
            onClick={togglePlayback}
            className={`p-3 rounded-full shadow-md active:scale-95 transition-colors ${isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'}`}
          >
            {isPlaying ? <Square size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
          </button>

          <button onClick={handleNext} className="p-2 bg-[#6b7a6b] rounded hover:bg-[#5b6a5b] active:scale-95" disabled={isPlaying}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center mt-2 border-t border-[#5b6a5b] pt-2 text-[10px] font-bold">
        <span>SPEED</span>
        <div className="flex gap-2">
          {[0.5, 0.75, 1, 1.25].map(t => (
            <button
              key={t}
              onClick={() => { setTempo(t); stopPlayback(); }}
              className={`px-2 py-1 rounded ${tempo === t ? 'bg-black text-[#8b9e8b]' : 'bg-[#6b7a6b] text-black'}`}
            >
              {t}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
