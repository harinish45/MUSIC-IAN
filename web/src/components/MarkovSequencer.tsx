import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Play, Shuffle, Square } from 'lucide-react';
import {
  MarkovMelodyGenerator,
  NOTE_NAMES,
  SCALE_INTERVALS,
  createMIDIBytes,
  midiToFrequency,
  midiToNoteName,
  type MelodyNoteEvent
} from '@music-ian/core';
import { synthEngine } from '../audio/synthEngine';

interface MarkovSequencerProps {
  rootNote: string;
  scaleType: string;
  bpm: number;
  onChangeRoot: (root: string) => void;
  onChangeScale: (scale: string) => void;
  onPlaybackChange: (playing: boolean) => void;
  onLoadIntoSequencer: (events: MelodyNoteEvent[]) => void;
}

const SCALE_KEYS = Object.keys(SCALE_INTERVALS);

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

export function MarkovSequencer({
  rootNote,
  scaleType,
  bpm,
  onChangeRoot,
  onChangeScale,
  onPlaybackChange,
  onLoadIntoSequencer
}: MarkovSequencerProps) {
  const [length, setLength] = useState(16);
  const [stepSpread, setStepSpread] = useState(2);
  const [melody, setMelody] = useState<MelodyNoteEvent[]>(() =>
    new MarkovMelodyGenerator(rootNote, scaleType).generate(16, 480, { stepSpread: 2 })
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);
  const indexRef = useRef(0);

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveIndex(null);
    onPlaybackChange(false);
  }, [onPlaybackChange]);

  const regenerate = useCallback(
    (nextRoot = rootNote, nextScale = scaleType, nextLen = length, nextSpread = stepSpread) => {
      stopPlayback();
      const gen = new MarkovMelodyGenerator(nextRoot, nextScale);
      setMelody(gen.generate(nextLen, 480, { stepSpread: nextSpread }));
    },
    [length, rootNote, scaleType, stepSpread, stopPlayback]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleStep = useCallback(
    (idx: number, seq: MelodyNoteEvent[], currentBpm: number) => {
      if (idx >= seq.length) {
        stopPlayback();
        return;
      }
      const ev = seq[idx];
      setActiveIndex(idx);
      const quarterSec = 60 / currentBpm;
      const durationSec = (ev.durationTicks / 480) * quarterSec;
      synthEngine.playNote(ev.note, ev.velocity, Math.max(0.12, durationSec * 0.88));

      indexRef.current = idx + 1;
      timerRef.current = window.setTimeout(() => {
        scheduleStep(idx + 1, seq, currentBpm);
      }, durationSec * 1000);
    },
    [stopPlayback]
  );

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (melody.length === 0) {
      return;
    }
    synthEngine.ensureContext();
    setIsPlaying(true);
    onPlaybackChange(true);
    indexRef.current = 0;
    scheduleStep(0, melody, bpm);
  };

  const midiBytes = useMemo(() => createMIDIBytes(melody, 480, bpm), [melody, bpm]);
  const hexHeader = useMemo(
    () =>
      Array.from(midiBytes.slice(0, 26))
        .map(b => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' '),
    [midiBytes]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="control-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <div>
          <div className="field-label">
            <span>Root Pitch</span>
            <span className="field-value">{rootNote}</span>
          </div>
          <select
            className="studio-select"
            value={rootNote}
            onChange={e => {
              onChangeRoot(e.target.value);
              regenerate(e.target.value, scaleType, length, stepSpread);
            }}
          >
            {NOTE_NAMES.map(n => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="field-label">
            <span>Scale / Mode</span>
            <span className="field-value">{scaleType}</span>
          </div>
          <select
            className="studio-select"
            value={scaleType}
            onChange={e => {
              onChangeScale(e.target.value);
              regenerate(rootNote, e.target.value, length, stepSpread);
            }}
          >
            {SCALE_KEYS.map(s => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="field-label">
            <span>Motif Length</span>
            <span className="field-value">{length} notes</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={8}
            max={24}
            step={2}
            value={length}
            onChange={e => {
              const nextLen = Number(e.target.value);
              setLength(nextLen);
              regenerate(rootNote, scaleType, nextLen, stepSpread);
            }}
          />
        </div>

        <div>
          <div className="field-label">
            <span>Markov Step Spread</span>
            <span className="field-value">±{stepSpread}</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={1}
            max={4}
            step={1}
            value={stepSpread}
            onChange={e => {
              const nextSpread = Number(e.target.value);
              setStepSpread(nextSpread);
              regenerate(rootNote, scaleType, length, nextSpread);
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn btn-primary" onClick={handleTogglePlay}>
          {isPlaying ? <Square size={14} /> : <Play size={14} />}
          {isPlaying ? 'Stop Motif' : 'Play Markov Motif'}
        </button>
        <button type="button" className="btn" onClick={() => regenerate()}>
          <Shuffle size={14} />
          Regenerate
        </button>
        <button type="button" className="btn" onClick={() => onLoadIntoSequencer(melody)}>
          Send to 16-Step Grid
        </button>
        <button
          type="button"
          className="btn btn-amber"
          onClick={() => downloadMidi(midiBytes, `music-ian-${rootNote}-${scaleType}.mid`)}
        >
          <Download size={14} />
          Export .MID ({midiBytes.length} B)
        </button>
      </div>

      {/* Piano-Roll / Note Cards */}
      <div className="roll-grid">
        {melody.map((item, idx) => {
          const name = midiToNoteName(item.note);
          const hz = midiToFrequency(item.note);
          const beatLabel =
            item.durationTicks <= 240 ? '1/8' : item.durationTicks === 480 ? '1/4' : '1/2';
          return (
            <button
              key={`${idx}-${item.note}`}
              type="button"
              className={`roll-cell ${activeIndex === idx ? 'playing' : ''}`}
              onClick={() => synthEngine.playNote(item.note, item.velocity, 0.35)}
              title={`${name} (${hz} Hz) · vel ${item.velocity}`}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.82rem', color: '#f8fafc' }}>
                {name}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#22d3ee', marginTop: 2 }}>{beatLabel}</div>
              <div
                style={{
                  marginTop: 4,
                  height: 4,
                  borderRadius: 99,
                  background: 'rgba(148, 163, 184, 0.2)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${Math.round((item.velocity / 127) * 100)}%`,
                    height: '100%',
                    background: activeIndex === idx ? '#f59e0b' : '#22d3ee'
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <div className="field-label">
          <span>SMF Type 0 Binary Stream Preview (MThd + MTrk)</span>
          <span className="field-value">{midiBytes.length} bytes</span>
        </div>
        <div className="hex-preview">{hexHeader} ...</div>
      </div>
    </div>
  );
}
