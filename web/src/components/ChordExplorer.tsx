import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Layers, Play, Square } from 'lucide-react';
import {
  PROGRESSIONS,
  createPolyphonicMIDIBytes,
  getCircleOfFifthsDistance,
  midiToNoteName,
  resolveProgression,
  type ResolvedChord,
  type ScheduledMIDIEvent
} from '@music-ian/core';
import { synthEngine } from '../audio/synthEngine';

interface ChordExplorerProps {
  rootNote: string;
  scaleType: string;
  bpm: number;
  onHighlightChord: (notes: number[], label: string) => void;
  onPlaybackChange: (playing: boolean) => void;
}

const PROGRESSION_KEYS = Object.keys(PROGRESSIONS) as (keyof typeof PROGRESSIONS)[];

function downloadMidi(bytes: Uint8Array, filename: string) {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'audio/midi' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ChordExplorer({
  rootNote,
  scaleType,
  bpm,
  onHighlightChord,
  onPlaybackChange
}: ChordExplorerProps) {
  const [progressionKey, setProgressionKey] = useState<keyof typeof PROGRESSIONS>('pop_axis');
  const [useSevenths, setUseSevenths] = useState(true);
  const [inversion, setInversion] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const chords: ResolvedChord[] = useMemo(
    () => resolveProgression(rootNote, progressionKey, scaleType, 4, useSevenths, inversion),
    [rootNote, progressionKey, scaleType, useSevenths, inversion]
  );

  const stopProgression = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveIndex(null);
    onPlaybackChange(false);
  }, [onPlaybackChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const auditionChord = (chord: ResolvedChord, idx: number) => {
    setActiveIndex(idx);
    onHighlightChord(chord.notes, `${chord.symbol} (${chord.roman})`);
    synthEngine.playChord(chord.notes, 88, 0.85);
  };

  const playProgression = () => {
    if (isPlaying) {
      stopProgression();
      return;
    }
    synthEngine.ensureContext();
    setIsPlaying(true);
    onPlaybackChange(true);

    const stepMs = (60 / bpm) * 2000; // 2 beats per chord
    const runStep = (idx: number) => {
      if (idx >= chords.length) {
        stopProgression();
        return;
      }
      const chord = chords[idx];
      setActiveIndex(idx);
      onHighlightChord(chord.notes, `${chord.symbol} (${chord.roman})`);
      synthEngine.playChord(chord.notes, 90, Math.max(0.4, (stepMs / 1000) * 0.88));
      timerRef.current = window.setTimeout(() => runStep(idx + 1), stepMs);
    };
    runStep(0);
  };

  const exportChordsMidi = () => {
    const events: ScheduledMIDIEvent[] = [];
    const chordTicks = 960; // half note per chord
    chords.forEach((chord, idx) => {
      const startTick = idx * chordTicks;
      chord.notes.forEach(note => {
        events.push({
          startTick,
          durationTicks: chordTicks - 40,
          note,
          velocity: 92,
          channel: 0
        });
      });
    });
    const bytes = createPolyphonicMIDIBytes(events, 480, bpm);
    downloadMidi(bytes, `music-ian-chords-${rootNote}-${progressionKey}.mid`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="control-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <div>
          <div className="field-label">
            <span>Progression Template</span>
            <span className="field-value">{chords.length} chords</span>
          </div>
          <select
            className="studio-select"
            value={progressionKey}
            onChange={e => {
              stopProgression();
              setProgressionKey(e.target.value as keyof typeof PROGRESSIONS);
            }}
          >
            {PROGRESSION_KEYS.map(key => (
              <option key={key} value={key}>
                {key.replace(/_/g, ' ')} ({PROGRESSIONS[key].slice(0, 4).join('-')})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="field-label">
            <span>Chord Voicing Inversion</span>
            <span className="field-value">{inversion === 0 ? 'Root' : `${inversion}st/nd`}</span>
          </div>
          <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {[0, 1, 2].map(inv => (
              <button
                key={inv}
                type="button"
                className={inversion === inv ? 'active' : ''}
                onClick={() => setInversion(inv)}
              >
                {inv === 0 ? 'Root' : inv === 1 ? '1st Inv' : '2nd Inv'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="field-label">
            <span>Extensions</span>
            <span className="field-value">{useSevenths ? '7th Voicings' : 'Triads'}</span>
          </div>
          <button
            type="button"
            className={`btn ${useSevenths ? 'btn-active' : ''}`}
            style={{ width: '100%' }}
            onClick={() => setUseSevenths(prev => !prev)}
          >
            <Layers size={14} />
            {useSevenths ? '7th Chords Enabled' : 'Triads Only'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn btn-primary" onClick={playProgression}>
          {isPlaying ? <Square size={14} /> : <Play size={14} />}
          {isPlaying ? 'Stop Progression' : 'Play Progression'}
        </button>
        <button type="button" className="btn btn-amber" onClick={exportChordsMidi}>
          <Download size={14} />
          Export Polyphonic .MID
        </button>
      </div>

      <div className="chord-cards">
        {chords.map((chord, idx) => {
          const prevRoot = idx > 0 ? chords[idx - 1].root : rootNote;
          const fifthDist = getCircleOfFifthsDistance(prevRoot, chord.root);
          return (
            <button
              key={`${idx}-${chord.roman}-${chord.symbol}`}
              type="button"
              className={`chord-card ${activeIndex === idx ? 'active' : ''}`}
              onClick={() => auditionChord(chord, idx)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
                  {chord.symbol}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#22d3ee' }}>
                  {chord.roman}
                </span>
              </div>
              <div style={{ marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#cbd5e1' }}>
                {chord.notes.map(n => midiToNoteName(n)).join(' · ')}
              </div>
              <div style={{ marginTop: 4, fontSize: '0.68rem', color: '#64748b' }}>
                MIDI [{chord.notes.join(', ')}] · 5ths Δ {fifthDist}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
