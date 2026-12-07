import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Grid3X3, Play, RotateCcw, Square } from 'lucide-react';
import {
  createMIDIBytes,
  getScaleNotes,
  midiToNoteName,
  type MelodyNoteEvent
} from '@music-ian/core';
import { synthEngine } from '../audio/synthEngine';

interface StepSequencerProps {
  rootNote: string;
  scaleType: string;
  bpm: number;
  importedSteps: (number | null)[] | null;
  onPlaybackChange: (playing: boolean) => void;
}

const STEP_COUNT = 16;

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

export function StepSequencer({
  rootNote,
  scaleType,
  bpm,
  importedSteps,
  onPlaybackChange
}: StepSequencerProps) {
  const scalePalette = useMemo(
    () => getScaleNotes(rootNote, scaleType, 4, 2).slice(0, 8),
    [rootNote, scaleType]
  );

  const [steps, setSteps] = useState<(number | null)[]>(() => {
    const base = getScaleNotes(rootNote, scaleType, 4, 2);
    return Array.from({ length: STEP_COUNT }, (_, i) =>
      i % 2 === 0 && base.length > 0 ? base[(i / 2) % base.length] : null
    );
  });
  const [currentStep, setCurrentStep] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);
  const stepIndexRef = useRef(0);
  const stepsRef = useRef(steps);

  useEffect(() => {
    stepsRef.current = steps;
  }, [steps]);

  useEffect(() => {
    if (importedSteps && importedSteps.length > 0) {
      const padded = Array.from({ length: STEP_COUNT }, (_, i) => importedSteps[i] ?? null);
      setSteps(padded);
    }
  }, [importedSteps]);

  const stopLoop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setCurrentStep(null);
    onPlaybackChange(false);
  }, [onPlaybackChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const tickStep = useCallback(() => {
    const idx = stepIndexRef.current % STEP_COUNT;
    setCurrentStep(idx);
    const note = stepsRef.current[idx];
    if (note !== null) {
      const stepSec = 60 / bpm / 4; // 16th note
      synthEngine.playNote(note, 96, Math.max(0.08, stepSec * 0.9));
    }
    stepIndexRef.current = (idx + 1) % STEP_COUNT;
  }, [bpm]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    const intervalMs = (60 / bpm / 4) * 1000;
    timerRef.current = window.setInterval(tickStep, intervalMs);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, bpm, tickStep]);

  const togglePlay = () => {
    if (isPlaying) {
      stopLoop();
      return;
    }
    synthEngine.ensureContext();
    stepIndexRef.current = 0;
    setIsPlaying(true);
    onPlaybackChange(true);
    tickStep();
  };

  const toggleCell = (stepIdx: number, midiNote: number) => {
    setSteps(prev => {
      const next = prev.slice();
      next[stepIdx] = prev[stepIdx] === midiNote ? null : midiNote;
      return next;
    });
    synthEngine.playNote(midiNote, 94, 0.22);
  };

  const exportSequencerMidi = () => {
    const events: MelodyNoteEvent[] = steps
      .filter((n): n is number => n !== null)
      .map(note => ({ note, durationTicks: 240, velocity: 95 }));
    if (events.length === 0) {
      return;
    }
    const bytes = createMIDIBytes(events, 480, bpm);
    downloadMidi(bytes, `music-ian-sequencer-${rootNote}-${scaleType}.mid`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-primary" onClick={togglePlay}>
            {isPlaying ? <Square size={14} /> : <Play size={14} />}
            {isPlaying ? 'Stop Loop' : 'Play 16-Step Loop'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setSteps(Array(STEP_COUNT).fill(null))}
          >
            <RotateCcw size={14} />
            Clear Grid
          </button>
          <button
            type="button"
            className="btn btn-amber"
            disabled={steps.every(s => s === null)}
            onClick={exportSequencerMidi}
          >
            <Download size={14} />
            Export .MID
          </button>
        </div>
        <span className="telemetry-pill">
          <Grid3X3 size={13} color="#22d3ee" />
          Scale Grid: <strong>{rootNote} {scaleType.replace(/_/g, ' ')}</strong>
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 640, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {scalePalette
            .slice()
            .reverse()
            .map(midiNote => {
              const name = midiToNoteName(midiNote);
              return (
                <div
                  key={midiNote}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '54px repeat(16, minmax(0, 1fr))',
                    gap: 4,
                    alignItems: 'center'
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      color: '#94a3b8'
                    }}
                  >
                    {name}
                  </span>
                  {Array.from({ length: STEP_COUNT }, (_, stepIdx) => {
                    const active = steps[stepIdx] === midiNote;
                    const isCursor = currentStep === stepIdx;
                    return (
                      <button
                        key={stepIdx}
                        type="button"
                        aria-label={`Step ${stepIdx + 1} ${name}`}
                        onClick={() => toggleCell(stepIdx, midiNote)}
                        style={{
                          height: 24,
                          borderRadius: 5,
                          border: isCursor
                            ? '1px solid #f59e0b'
                            : active
                              ? '1px solid #22d3ee'
                              : '1px solid rgba(148, 163, 184, 0.14)',
                          background: active
                            ? isCursor
                              ? '#f59e0b'
                              : 'rgba(34, 211, 238, 0.45)'
                            : isCursor
                              ? 'rgba(245, 158, 11, 0.18)'
                              : stepIdx % 4 === 0
                                ? 'rgba(30, 41, 59, 0.8)'
                                : 'rgba(15, 23, 42, 0.6)',
                          cursor: 'pointer'
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
