import { useCallback, useState } from 'react';
import { AudioWaveform, Disc3, Grid3X3, Music2, Sparkles, VolumeX } from 'lucide-react';
import { midiToFrequency, midiToNoteName, type MelodyNoteEvent } from '@music-ian/core';
import { DEFAULT_SYNTH_PARAMS, SynthParams, synthEngine } from './audio/synthEngine';
import { ChordExplorer } from './components/ChordExplorer';
import { MarkovSequencer } from './components/MarkovSequencer';
import { PianoKeyboard } from './components/PianoKeyboard';
import { StepSequencer } from './components/StepSequencer';
import { SynthControls } from './components/SynthControls';
import { ThreeAudioStage } from './components/ThreeAudioStage';

type StudioTab = 'markov' | 'chords' | 'sequencer';

export function App() {
  const [rootNote, setRootNote] = useState('A');
  const [scaleType, setScaleType] = useState('blues');
  const [baseOctave, setBaseOctave] = useState(4);
  const [bpm, setBpm] = useState(116);
  const [synthParams, setSynthParams] = useState<SynthParams>(DEFAULT_SYNTH_PARAMS);
  const [activeTab, setActiveTab] = useState<StudioTab>('markov');
  const [highlightedChordNotes, setHighlightedChordNotes] = useState<number[]>([]);
  const [activeChordLabel, setActiveChordLabel] = useState('Free Play');
  const [lastNoteInfo, setLastNoteInfo] = useState<{ name: string; hz: number }>({
    name: 'A4',
    hz: 440
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [importedSteps, setImportedSteps] = useState<(number | null)[] | null>(null);

  const handleParamsChange = useCallback((next: SynthParams) => {
    setSynthParams(next);
    synthEngine.setParams(next);
  }, []);

  const handleNotePlayed = useCallback((midiNote: number) => {
    setLastNoteInfo({
      name: midiToNoteName(midiNote),
      hz: midiToFrequency(midiNote)
    });
  }, []);

  const handleHighlightChord = useCallback((notes: number[], label: string) => {
    setHighlightedChordNotes(notes);
    setActiveChordLabel(label);
    if (notes.length > 0) {
      setLastNoteInfo({
        name: midiToNoteName(notes[0]),
        hz: midiToFrequency(notes[0])
      });
    }
  }, []);

  const handleLoadIntoSequencer = useCallback((events: MelodyNoteEvent[]) => {
    setImportedSteps(events.slice(0, 16).map(e => e.note));
    setActiveTab('sequencer');
  }, []);

  return (
    <div className="studio-shell">
      {/* Header Bar */}
      <header className="studio-header">
        <div className="brand-block">
          <div className="brand-badge">
            <AudioWaveform size={22} />
          </div>
          <div>
            <h1 className="brand-title">MUSIC-IAN Studio</h1>
            <p className="brand-sub">
              Algorithmic Music Theory · Web Audio Synthesizer · SMF Type 0 MIDI · Three.js 3D Stage
            </p>
          </div>
        </div>

        <div className="telemetry-strip">
          <span className="telemetry-pill">
            <Music2 size={13} color="#22d3ee" />
            KEY <strong>{rootNote} {scaleType.replace(/_/g, ' ')}</strong>
          </span>
          <span className="telemetry-pill">
            LAST <strong>{lastNoteInfo.name}</strong> ({lastNoteInfo.hz} Hz)
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              synthEngine.stopAll();
              setIsPlaying(false);
            }}
            title="Panic / Stop all active synthesizer voices"
          >
            <VolumeX size={14} color="#f43f5e" />
            All Notes Off
          </button>
        </div>
      </header>

      {/* Main 3D Stage + Synth Controls */}
      <section className="stage-and-rack">
        <ThreeAudioStage
          bpm={bpm}
          activeChordLabel={activeChordLabel}
          scaleLabel={`${rootNote} ${scaleType.replace(/_/g, ' ')}`}
          isPlaying={isPlaying}
        />
        <SynthControls
          params={synthParams}
          bpm={bpm}
          onChangeParams={handleParamsChange}
          onChangeBpm={setBpm}
        />
      </section>

      {/* Composition & Theory Workbench */}
      <section className="panel">
        <div className="panel-header">
          <div className="segmented" role="tablist" aria-label="Studio modules">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'markov'}
              className={activeTab === 'markov' ? 'active' : ''}
              onClick={() => setActiveTab('markov')}
            >
              <Sparkles size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Markov Composer &amp; MIDI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chords'}
              className={activeTab === 'chords' ? 'active' : ''}
              onClick={() => setActiveTab('chords')}
            >
              <Disc3 size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Chord Progression Explorer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sequencer'}
              className={activeTab === 'sequencer' ? 'active' : ''}
              onClick={() => setActiveTab('sequencer')}
            >
              <Grid3X3 size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              16-Step Sequencer
            </button>
          </div>

          <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
            Zero-dependency SMF Type 0 binary serialization powered by <code>@music-ian/core</code>
          </span>
        </div>

        {activeTab === 'markov' && (
          <MarkovSequencer
            rootNote={rootNote}
            scaleType={scaleType}
            bpm={bpm}
            onChangeRoot={setRootNote}
            onChangeScale={setScaleType}
            onPlaybackChange={setIsPlaying}
            onLoadIntoSequencer={handleLoadIntoSequencer}
          />
        )}

        {activeTab === 'chords' && (
          <ChordExplorer
            rootNote={rootNote}
            scaleType={scaleType}
            bpm={bpm}
            onHighlightChord={handleHighlightChord}
            onPlaybackChange={setIsPlaying}
          />
        )}

        {activeTab === 'sequencer' && (
          <StepSequencer
            rootNote={rootNote}
            scaleType={scaleType}
            bpm={bpm}
            importedSteps={importedSteps}
            onPlaybackChange={setIsPlaying}
          />
        )}
      </section>

      {/* Interactive Scale Keyboard */}
      <PianoKeyboard
        rootNote={rootNote}
        scaleType={scaleType}
        baseOctave={baseOctave}
        highlightedChordNotes={highlightedChordNotes}
        onChangeOctave={setBaseOctave}
        onNotePlayed={handleNotePlayed}
      />
    </div>
  );
}

export default App;
