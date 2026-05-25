import { useEffect, useState, useRef, useCallback } from 'react';
import * as Tone from 'tone';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const START_OCTAVE = 3;
const NUM_OCTAVES = 2;

interface KeyProps {
  note: string;
  isBlack: boolean;
  isActive: boolean;
  onMouseDown: () => void;
  onMouseUp: () => void;
  onMouseEnter: () => void;
}

const PianoKey = ({ note, isBlack, isActive, onMouseDown, onMouseUp, onMouseEnter }: KeyProps) => {
  return (
    <div
      onMouseDown={(e) => { e.preventDefault(); onMouseDown(); }}
      onMouseUp={(e) => { e.preventDefault(); onMouseUp(); }}
      onMouseLeave={(e) => { e.preventDefault(); onMouseUp(); }}
      onMouseEnter={(e) => { e.preventDefault(); onMouseEnter(); }}
      onTouchStart={(e) => { e.preventDefault(); onMouseDown(); }}
      onTouchEnd={(e) => { e.preventDefault(); onMouseUp(); }}
      onTouchCancel={(e) => { e.preventDefault(); onMouseUp(); }}
      className={`relative select-none ${
        isBlack
          ? `w-8 h-28 -mx-4 z-10 bg-black rounded-b flex-shrink-0 cursor-pointer border border-neutral-800 ${isActive ? 'bg-neutral-800 border-neutral-600 shadow-inner' : 'shadow-md'}`
          : `w-12 h-48 bg-white rounded-b flex-shrink-0 cursor-pointer border border-neutral-300 z-0 ${isActive ? 'bg-neutral-200 border-neutral-400 shadow-inner' : 'shadow-sm hover:bg-neutral-50'}`
      }`}
    >
      {!isBlack && (
        <span className="absolute bottom-2 left-0 right-0 text-center text-xs text-neutral-400 font-medium pointer-events-none">
          {note.replace(/\d/g, '')}
        </span>
      )}
    </div>
  );
};

export default function Keyboard({ onNotesChange }: { onNotesChange?: (notes: Set<string>) => void }) {
  const [synth, setSynth] = useState<Tone.PolySynth | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const isMouseDown = useRef(false);

  const keyMapRef = useRef<Record<string, string>>({
    'a': 'C3', 'w': 'C#3', 's': 'D3', 'e': 'D#3', 'd': 'E3', 'f': 'F3', 't': 'F#3', 'g': 'G3', 'y': 'G#3', 'h': 'A3', 'u': 'A#3', 'j': 'B3',
    'k': 'C4', 'o': 'C#4', 'l': 'D4', 'p': 'D#4', ';': 'E4', '\'': 'F4'
  });

  useEffect(() => {
    const initSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.2, release: 1.2 }
    }).toDestination();

    const filter = new Tone.Filter(2000, "lowpass").toDestination();
    initSynth.connect(filter);

    setSynth(initSynth);

    return () => {
      initSynth.dispose();
      filter.dispose();
    };
  }, []); // Run once

  const playNote = useCallback(async (note: string) => {
    if (!synth) return;
    await Tone.start();
    synth.triggerAttack(note);
    setActiveNotes(prev => {
      const next = new Set(prev).add(note);
      onNotesChange?.(next);
      return next;
    });
  }, [synth, onNotesChange]);

  const stopNote = useCallback((note: string) => {
    if (!synth) return;
    synth.triggerRelease(note);
    setActiveNotes(prev => {
      const newSet = new Set(prev);
      newSet.delete(note);
      onNotesChange?.(newSet);
      return newSet;
    });
  }, [synth, onNotesChange]);

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = keyMapRef.current[e.key.toLowerCase()];
      if (note && synth) {
        await playNote(note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = keyMapRef.current[e.key.toLowerCase()];
      if (note) {
        stopNote(note);
      }
    };

    const handleGlobalMouseUp = () => {
      isMouseDown.current = false;
      activeNotes.forEach(n => stopNote(n));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [synth, activeNotes, playNote, stopNote]);

  const handleMouseEnter = (note: string) => {
    if (isMouseDown.current) {
      playNote(note);
    }
  };

  const keys = [];
  for (let octave = START_OCTAVE; octave < START_OCTAVE + NUM_OCTAVES; octave++) {
    for (let i = 0; i < NOTES.length; i++) {
      const noteName = NOTES[i];
      const fullNote = `${noteName}${octave}`;
      const isBlack = noteName.includes('#');
      keys.push({ fullNote, isBlack });
    }
  }

  return (
    <div
      className="flex justify-center w-full h-full pt-1 px-4 overflow-x-auto overflow-y-hidden"
      onMouseDown={() => { isMouseDown.current = true; }}
      onMouseUp={() => { isMouseDown.current = false; }}
      onMouseLeave={() => { isMouseDown.current = false; }}
    >
      <div className="flex relative items-start h-full">
        {keys.map(({ fullNote, isBlack }) => (
          <PianoKey
            key={fullNote}
            note={fullNote}
            isBlack={isBlack}
            isActive={activeNotes.has(fullNote)}
            onMouseDown={() => {
              isMouseDown.current = true;
              playNote(fullNote);
            }}
            onMouseUp={() => stopNote(fullNote)}
            onMouseEnter={() => handleMouseEnter(fullNote)}
          />
        ))}
      </div>
    </div>
  );
}
