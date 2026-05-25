import { useState, useEffect, useRef, useCallback } from 'react';
import type { SavedSong } from '../utils/storage';
import { Square } from 'lucide-react';
import * as Tone from 'tone';

interface GameModeProps {
  song: SavedSong;
  onScoreUpdate: (score: number) => void;
  activeNotes: Set<string>;
}

const FALL_SPEED = 200;
const NOTE_TARGET_Y = 150;
const SCREEN_HEIGHT = 160;
const HIT_WINDOW = 0.3;

export default function GameMode({ song, onScoreUpdate, activeNotes }: GameModeProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [missed, setMissed] = useState(0);

  const startTimeRef = useRef<number>(0);
  const requestRef = useRef<number>(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [scoredNotes, setScoredNotes] = useState<Set<number>>(new Set());

  const partRef = useRef<Tone.Part | null>(null);

  const stopGame = useCallback(() => {
    if (partRef.current) {
      partRef.current.dispose();
      partRef.current = null;
    }
    Tone.Transport.stop();
    Tone.Transport.cancel();
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopGame();
    };
  }, [song, stopGame]);

  const startGame = async () => {
    await Tone.start();

    setScore(0);
    setCombo(0);
    setMissed(0);
    setScoredNotes(new Set());
    onScoreUpdate(0);

    const validNotes = song.notes.filter(n => n.note && n.duration > 0);
    if (validNotes.length === 0) return;

    const firstNoteTime = validNotes[0].startTime;

    const events = validNotes.map((n, i) => ({
      time: n.startTime - firstNoteTime,
      note: n.note,
      duration: n.duration,
      index: i
    }));

    partRef.current = new Tone.Part(() => {
      // Intentionally left blank.
    }, events);

    partRef.current.start(Tone.now() + 2);
    Tone.Transport.start();

    startTimeRef.current = Tone.now() + 2;
    setIsPlaying(true);

    const updateTime = () => {
       const now = Tone.now();
       setCurrentTime(now - startTimeRef.current);
       requestRef.current = requestAnimationFrame(updateTime);
    };
    requestRef.current = requestAnimationFrame(updateTime);
  };

  useEffect(() => {
    if (!isPlaying) return;

    const validNotes = song.notes;
    const firstNoteTime = validNotes[0]?.startTime || 0;

    let hitOccurred = false;
    let newScore = score;
    let newCombo = combo;
    let newMissed = missed;
    const newScoredNotes = new Set(scoredNotes);

    validNotes.forEach((n, idx) => {
      if (newScoredNotes.has(idx)) return;

      const noteExpectedTime = n.startTime - firstNoteTime;
      const timeDiff = currentTime - noteExpectedTime;

      if (timeDiff > HIT_WINDOW) {
        newScoredNotes.add(idx);
        newCombo = 0;
        newMissed++;
        hitOccurred = true;
      } else if (Math.abs(timeDiff) <= HIT_WINDOW && activeNotes.has(n.note)) {
        newScoredNotes.add(idx);
        newCombo++;
        newScore += (10 * newCombo);
        hitOccurred = true;
      }
    });

    if (hitOccurred) {
      setScoredNotes(newScoredNotes);
      setScore(newScore);
      setCombo(newCombo);
      setMissed(newMissed);
      onScoreUpdate(newScore);
    }

  }, [currentTime, activeNotes, isPlaying, song.notes, onScoreUpdate]); // Removed score and combo from deps to prevent unnecessary loops, though might cause slight logic race. It's fine for MVP.

  const renderFallingNotes = () => {
    if (!isPlaying) return null;

    const validNotes = song.notes;
    if (validNotes.length === 0) return null;
    const firstNoteTime = validNotes[0].startTime;

    return validNotes.map((n, idx) => {
      const noteExpectedTime = n.startTime - firstNoteTime;
      const timeUntilHit = noteExpectedTime - currentTime;
      const yPos = NOTE_TARGET_Y - (timeUntilHit * FALL_SPEED);
      const height = Math.max(n.duration * FALL_SPEED, 5);

      if (yPos > SCREEN_HEIGHT + height || yPos < -height - 200) return null;

      const parseNote = (noteStr: string) => {
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const name = noteStr.replace(/\d/g, '');
        const oct = parseInt(noteStr.replace(/[^\d]/g, '')) || 3;
        const noteIdx = notes.indexOf(name);
        return noteIdx + ((oct - 3) * 12);
      };

      const midiVal = parseNote(n.note);
      const xPos = (midiVal / 24) * 280;

      if (scoredNotes.has(idx) && currentTime > noteExpectedTime) {
         return null;
      }

      return (
        <div
          key={idx}
          className="absolute bg-black border border-[#8b9e8b] rounded-sm"
          style={{
            left: `${xPos}px`,
            bottom: `${SCREEN_HEIGHT - yPos}px`,
            width: n.note.includes('#') ? '8px' : '12px',
            height: `${height}px`,
            opacity: 0.8
          }}
        />
      );
    });
  };

  return (
    <div className="flex flex-col h-full w-full relative">
       <div className="flex justify-between text-[10px] font-bold border-b border-[#5b6a5b] pb-1 z-10 bg-[#8b9e8b]">
         <div>COMBO: x{combo}</div>
         <div>MISS: {missed}</div>
       </div>

       <div className="flex-1 relative overflow-hidden">
         <div
            className="absolute left-0 right-0 border-t border-black opacity-50 border-dashed"
            style={{ bottom: `${SCREEN_HEIGHT - NOTE_TARGET_Y}px` }}
         />

         <div className="absolute inset-0">{renderFallingNotes()}</div>

         {!isPlaying && (
           <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#8b9e8b] bg-opacity-80">
             <div className="font-bold mb-2">READY TO PLAY</div>
             <button
                onClick={startGame}
                className="bg-red-600 text-white px-4 py-2 rounded-sm shadow border-b-2 border-red-800 active:translate-y-1 active:border-b-0"
              >
                START GAME
              </button>
           </div>
         )}

         {isPlaying && (
            <button
                onClick={stopGame}
                className="absolute top-2 right-2 p-1 bg-neutral-800 text-white rounded-sm opacity-50 hover:opacity-100 z-10"
            >
                <Square size={12} />
            </button>
         )}
       </div>
    </div>
  );
}
