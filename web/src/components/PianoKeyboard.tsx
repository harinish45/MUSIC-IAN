import { useEffect, useState } from 'react';
import { Keyboard } from 'lucide-react';
import { getScaleNotes, midiToFrequency, midiToNoteName } from '@music-ian/core';
import { synthEngine } from '../audio/synthEngine';

interface PianoKeyboardProps {
  rootNote: string;
  scaleType: string;
  baseOctave: number;
  highlightedChordNotes: number[];
  onChangeOctave: (octave: number) => void;
  onNotePlayed: (midiNote: number) => void;
}

const BLACK_KEY_INDICES = new Set([1, 3, 6, 8, 10]);

// Map computer keyboard keys to semitone offsets from baseOctave C
const KEYBOARD_BINDINGS: Record<string, number> = {
  a: 0,
  w: 1,
  s: 2,
  e: 3,
  d: 4,
  f: 5,
  t: 6,
  g: 7,
  y: 8,
  h: 9,
  u: 10,
  j: 11,
  k: 12,
  o: 13,
  l: 14,
  p: 15,
  ';': 16
};

export function PianoKeyboard({
  rootNote,
  scaleType,
  baseOctave,
  highlightedChordNotes,
  onChangeOctave,
  onNotePlayed
}: PianoKeyboardProps) {
  const [pressedNotes, setPressedNotes] = useState<Set<number>>(new Set());
  const [lastInfo, setLastInfo] = useState<{ name: string; midi: number; hz: number } | null>(null);

  const startMidi = (baseOctave + 1) * 12;
  const totalKeys = 24; // 2 full octaves
  const scaleMidiSet = new Set(getScaleNotes(rootNote, scaleType, baseOctave, 3));
  const chordMidiSet = new Set(highlightedChordNotes);

  const pressNote = (midiNote: number) => {
    synthEngine.triggerAttack(midiNote, 102);
    onNotePlayed(midiNote);
    setLastInfo({
      name: midiToNoteName(midiNote),
      midi: midiNote,
      hz: midiToFrequency(midiNote)
    });
    setPressedNotes(prev => {
      const next = new Set(prev);
      next.add(midiNote);
      return next;
    });
  };

  const releaseNote = (midiNote: number) => {
    synthEngine.triggerRelease(midiNote);
    setPressedNotes(prev => {
      if (!prev.has(midiNote)) {
        return prev;
      }
      const next = new Set(prev);
      next.delete(midiNote);
      return next;
    });
  };

  useEffect(() => {
    const downKeys = new Set<string>();

    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        return;
      }
      const key = event.key.toLowerCase();
      if (downKeys.has(key)) {
        return;
      }
      const offset = KEYBOARD_BINDINGS[key];
      if (offset === undefined) {
        return;
      }
      downKeys.add(key);
      const midi = startMidi + offset;
      if (midi >= 0 && midi <= 127) {
        synthEngine.triggerAttack(midi, 102);
        onNotePlayed(midi);
        setLastInfo({
          name: midiToNoteName(midi),
          midi,
          hz: midiToFrequency(midi)
        });
        setPressedNotes(prev => new Set(prev).add(midi));
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!downKeys.has(key)) {
        return;
      }
      downKeys.delete(key);
      const offset = KEYBOARD_BINDINGS[key];
      if (offset === undefined) {
        return;
      }
      const midi = startMidi + offset;
      synthEngine.triggerRelease(midi);
      setPressedNotes(prev => {
        const next = new Set(prev);
        next.delete(midi);
        return next;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startMidi, onNotePlayed]);

  const whiteKeys: { midi: number; label: string }[] = [];
  const blackKeys: { midi: number; label: string; leftPct: number }[] = [];

  for (let i = 0; i < totalKeys; i++) {
    const midi = startMidi + i;
    if (midi > 127) {
      break;
    }
    const semitone = midi % 12;
    const label = midiToNoteName(midi);
    if (!BLACK_KEY_INDICES.has(semitone)) {
      whiteKeys.push({ midi, label });
    }
  }

  const whiteCount = whiteKeys.length;
  let seenWhites = 0;
  for (let i = 0; i < totalKeys; i++) {
    const midi = startMidi + i;
    if (midi > 127) {
      break;
    }
    const semitone = midi % 12;
    if (!BLACK_KEY_INDICES.has(semitone)) {
      seenWhites++;
    } else {
      const leftPct = (seenWhites / whiteCount) * 100;
      blackKeys.push({
        midi,
        label: midiToNoteName(midi),
        leftPct
      });
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Keyboard size={17} color="#22d3ee" />
          Interactive Scale &amp; Synth Keyboard (Keys: A–L / W–P)
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {lastInfo && (
            <span className="telemetry-pill">
              PITCH <strong>{lastInfo.name}</strong> · MIDI <strong>{lastInfo.midi}</strong> ·{' '}
              <strong>{lastInfo.hz} Hz</strong>
            </span>
          )}
          <div className="segmented" role="group" aria-label="Base octave">
            {[2, 3, 4, 5].map(oct => (
              <button
                key={oct}
                type="button"
                className={baseOctave === oct ? 'active' : ''}
                onClick={() => onChangeOctave(oct)}
              >
                C{oct}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="piano-scroll">
        <div className="piano-keys">
          {whiteKeys.map(k => {
            const isPressed = pressedNotes.has(k.midi);
            const inScale = scaleMidiSet.has(k.midi);
            const inChord = chordMidiSet.has(k.midi);
            return (
              <button
                key={k.midi}
                type="button"
                aria-label={`Play ${k.label}`}
                className={`piano-white ${inScale ? 'in-scale' : ''} ${isPressed ? 'active' : ''} ${inChord ? 'chord-hit' : ''}`}
                onPointerDown={() => pressNote(k.midi)}
                onPointerUp={() => releaseNote(k.midi)}
                onPointerLeave={() => releaseNote(k.midi)}
                onPointerCancel={() => releaseNote(k.midi)}
              >
                <span>{k.label}</span>
              </button>
            );
          })}

          {blackKeys.map(k => {
            const isPressed = pressedNotes.has(k.midi);
            const inScale = scaleMidiSet.has(k.midi);
            const inChord = chordMidiSet.has(k.midi);
            return (
              <button
                key={k.midi}
                type="button"
                aria-label={`Play ${k.label}`}
                style={{ left: `${k.leftPct}%` }}
                className={`piano-black ${inScale ? 'in-scale' : ''} ${isPressed ? 'active' : ''} ${inChord ? 'chord-hit' : ''}`}
                onPointerDown={e => {
                  e.stopPropagation();
                  pressNote(k.midi);
                }}
                onPointerUp={() => releaseNote(k.midi)}
                onPointerLeave={() => releaseNote(k.midi)}
                onPointerCancel={() => releaseNote(k.midi)}
              >
                <span>{k.label.replace(/\d+$/, '')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
