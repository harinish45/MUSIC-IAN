import { Sliders } from 'lucide-react';
import { FilterMode, SynthParams, WaveformType } from '../audio/synthEngine';

interface SynthControlsProps {
  params: SynthParams;
  bpm: number;
  onChangeParams: (next: SynthParams) => void;
  onChangeBpm: (nextBpm: number) => void;
}

const WAVEFORMS: WaveformType[] = ['sine', 'triangle', 'sawtooth', 'square'];
const FILTER_MODES: FilterMode[] = ['lowpass', 'bandpass', 'highpass'];

export function SynthControls({
  params,
  bpm,
  onChangeParams,
  onChangeBpm
}: SynthControlsProps) {
  const update = <K extends keyof SynthParams>(key: K, value: SynthParams[K]) => {
    onChangeParams({ ...params, [key]: value });
  };

  // Compute SVG ADSR envelope preview path inside 260x58
  const aX = 10 + Math.min(60, params.attack * 75);
  const dX = aX + Math.min(75, params.decay * 65);
  const sY = 50 - params.sustain * 40;
  const rX = Math.min(250, dX + 45 + params.release * 40);
  const envPath = `M 10 50 L ${aX.toFixed(1)} 10 L ${dX.toFixed(1)} ${sY.toFixed(1)} L ${(dX + 35).toFixed(1)} ${sY.toFixed(1)} L ${rX.toFixed(1)} 50`;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel-header" style={{ marginBottom: 0 }}>
        <h2 className="panel-title">
          <Sliders size={17} color="#f59e0b" />
          Web Audio Synthesizer Rack
        </h2>
        <span className="telemetry-pill">
          TEMPO <strong>{bpm} BPM</strong>
        </span>
      </div>

      {/* Waveform selector */}
      <div>
        <div className="field-label">
          <span>Oscillator Waveform</span>
          <span className="field-value">{params.waveform.toUpperCase()}</span>
        </div>
        <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {WAVEFORMS.map(wf => (
            <button
              key={wf}
              type="button"
              className={params.waveform === wf ? 'active' : ''}
              onClick={() => update('waveform', wf)}
            >
              {wf}
            </button>
          ))}
        </div>
      </div>

      {/* ADSR Curve SVG */}
      <div
        style={{
          borderRadius: 10,
          border: '1px solid rgba(148, 163, 184, 0.16)',
          background: 'rgba(2, 6, 23, 0.65)',
          padding: '6px 8px'
        }}
      >
        <svg viewBox="0 0 260 58" width="100%" height="58" aria-label="ADSR envelope curve">
          <path d={envPath} fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx={aX} cy={10} r="3" fill="#f59e0b" />
          <circle cx={dX} cy={sY} r="3" fill="#22d3ee" />
          <circle cx={rX} cy={50} r="3" fill="#10b981" />
        </svg>
      </div>

      {/* ADSR Sliders */}
      <div className="control-grid">
        <div>
          <div className="field-label">
            <span>Attack</span>
            <span className="field-value">{Math.round(params.attack * 1000)} ms</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0.005}
            max={0.8}
            step={0.005}
            value={params.attack}
            onChange={e => update('attack', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Decay</span>
            <span className="field-value">{Math.round(params.decay * 1000)} ms</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0.03}
            max={1.2}
            step={0.01}
            value={params.decay}
            onChange={e => update('decay', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Sustain</span>
            <span className="field-value">{Math.round(params.sustain * 100)}%</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0.05}
            max={1}
            step={0.01}
            value={params.sustain}
            onChange={e => update('sustain', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Release</span>
            <span className="field-value">{Math.round(params.release * 1000)} ms</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0.04}
            max={1.8}
            step={0.02}
            value={params.release}
            onChange={e => update('release', Number(e.target.value))}
          />
        </div>
      </div>

      {/* Filter & Global */}
      <div className="control-grid">
        <div>
          <div className="field-label">
            <span>Filter Cutoff</span>
            <span className="field-value">{params.cutoffHz} Hz</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={180}
            max={12000}
            step={20}
            value={params.cutoffHz}
            onChange={e => update('cutoffHz', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Resonance (Q)</span>
            <span className="field-value">{params.resonanceQ.toFixed(1)}</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0.5}
            max={14}
            step={0.1}
            value={params.resonanceQ}
            onChange={e => update('resonanceQ', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Filter Mode</span>
            <span className="field-value">{params.filterMode}</span>
          </div>
          <select
            className="studio-select"
            value={params.filterMode}
            onChange={e => update('filterMode', e.target.value as FilterMode)}
          >
            {FILTER_MODES.map(mode => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="field-label">
            <span>Tempo (BPM)</span>
            <span className="field-value">{bpm}</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={60}
            max={180}
            step={1}
            value={bpm}
            onChange={e => onChangeBpm(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="control-grid">
        <div>
          <div className="field-label">
            <span>Unison Detune</span>
            <span className="field-value">{params.detuneCents} ct</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0}
            max={35}
            step={1}
            value={params.detuneCents}
            onChange={e => update('detuneCents', Number(e.target.value))}
          />
        </div>
        <div>
          <div className="field-label">
            <span>Master Gain</span>
            <span className="field-value">{Math.round(params.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            className="studio-range"
            min={0}
            max={1}
            step={0.02}
            value={params.masterVolume}
            onChange={e => update('masterVolume', Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}
