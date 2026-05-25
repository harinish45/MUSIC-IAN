import { useState, useEffect } from 'react';
import { Settings, Music, Play, Upload as UploadIcon } from 'lucide-react';
import Keyboard from './components/Keyboard';
import Library from './components/Library';
import UploadView from './components/UploadView';
import PracticeMode from './components/PracticeMode';
import GameMode from './components/GameMode';
import type { SavedSong } from './utils/storage';
import * as Tone from 'tone';

type ViewMode = 'library' | 'upload' | 'practice' | 'game';

function App() {
  const [currentView, setCurrentView] = useState<ViewMode>('library');
  const [selectedSong, setSelectedSong] = useState<SavedSong | null>(null);
  const [_, setGameScore] = useState(0);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());

  // We need a global Tone start to ensure audio works
  useEffect(() => {
    const handleFirstInteraction = async () => {
      await Tone.start();
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };
    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('keydown', handleFirstInteraction);
    window.addEventListener('touchstart', handleFirstInteraction);
    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, []);

  const handleSelectSong = (song: SavedSong, mode: 'practice' | 'game') => {
    setSelectedSong(song);
    setCurrentView(mode);
  };

  const renderLCDContent = () => {
    switch (currentView) {
      case 'library':
        return <Library onSelectSong={handleSelectSong} />;
      case 'upload':
        return <UploadView onUploadComplete={() => setCurrentView('library')} />;
      case 'practice':
        if (!selectedSong) return <div>NO SONG SELECTED</div>;
        return <PracticeMode song={selectedSong!} />;
      case 'game':
        if (!selectedSong) return <div>NO SONG SELECTED</div>;
        return <GameMode song={selectedSong!} onScoreUpdate={setGameScore} activeNotes={activeNotes} />;
      default:
        return <div>READY</div>;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex items-center justify-center p-4 select-none touch-manipulation">
      {/* Main Keyboard Body */}
      <div className="w-full max-w-4xl bg-[#1a1a1a] rounded-t-xl rounded-b-md shadow-2xl border-t-8 border-neutral-800 flex flex-col relative overflow-hidden ring-1 ring-black">

        {/* Top Speaker Grilles & Branding */}
        <div className="h-16 flex items-center justify-between px-8 border-b border-neutral-800">
          <div className="flex gap-2">
            {[...Array(6)].map((_, i) => (
              <div key={`left-speaker-${i}`} className="w-1.5 h-8 bg-neutral-800 rounded-full"></div>
            ))}
          </div>
          <h1 className="text-2xl font-bold tracking-widest text-neutral-400 italic">JULES-TONE</h1>
          <div className="flex gap-2">
            {[...Array(6)].map((_, i) => (
              <div key={`right-speaker-${i}`} className="w-1.5 h-8 bg-neutral-800 rounded-full"></div>
            ))}
          </div>
        </div>

        {/* Control Panel Area */}
        <div className="flex p-6 gap-6 h-64 bg-gradient-to-b from-[#222] to-[#1a1a1a]">

          {/* Left Controls */}
          <div className="flex-1 flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setCurrentView('library')}
                className={`flex items-center gap-2 px-4 py-2 rounded-sm border-b-4 active:border-b-0 active:translate-y-1 transition-all ${currentView === 'library' ? 'bg-blue-600 border-blue-800 text-white' : 'bg-neutral-700 border-neutral-900 text-neutral-300'}`}
              >
                <Music size={16} /> Library
              </button>
              <button
                onClick={() => setCurrentView('upload')}
                className={`flex items-center gap-2 px-4 py-2 rounded-sm border-b-4 active:border-b-0 active:translate-y-1 transition-all ${currentView === 'upload' ? 'bg-orange-500 border-orange-700 text-white' : 'bg-neutral-700 border-neutral-900 text-neutral-300'}`}
              >
                <UploadIcon size={16} /> Upload
              </button>
            </div>

            <div className="mt-auto">
              <p className="text-xs text-neutral-500 max-w-[200px] italic">
                Best for simple melodies/instrumentals; complex songs may be simplified.
              </p>
            </div>
          </div>

          {/* Center LCD Display */}
          <div className="w-80 h-full bg-[#8b9e8b] rounded-md border-4 border-[#5b6a5b] shadow-inner p-4 flex flex-col relative overflow-hidden">
             {/* LCD grid effect overlay */}
             <div className="absolute inset-0 pointer-events-none opacity-10" style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '3px 3px' }}></div>

             <div className="relative z-10 flex flex-col h-full text-black font-mono">
                <div className="text-xs mb-2 opacity-70 flex justify-between border-b border-[#5b6a5b] pb-1">
                  <span>MODE: {currentView.toUpperCase()}</span>
                  <span>{selectedSong ? 'SONG LOADED' : 'READY'}</span>
                </div>

                <div className="flex-1 flex overflow-hidden">
                  {renderLCDContent()}
                </div>
             </div>
          </div>

          {/* Right Controls */}
          <div className="flex-1 flex flex-col gap-4 items-end">
            <div className="flex gap-3">
              <button
                onClick={() => setCurrentView('practice')}
                disabled={!selectedSong}
                className={`flex items-center gap-2 px-4 py-2 rounded-sm border-b-4 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${currentView === 'practice' ? 'bg-green-600 border-green-800 text-white' : 'bg-neutral-700 border-neutral-900 text-neutral-300'}`}
              >
                <Settings size={16} /> Practice
              </button>
              <button
                onClick={() => setCurrentView('game')}
                disabled={!selectedSong}
                className={`flex items-center gap-2 px-4 py-2 rounded-sm border-b-4 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${currentView === 'game' ? 'bg-red-600 border-red-800 text-white' : 'bg-neutral-700 border-neutral-900 text-neutral-300'}`}
              >
                <Play size={16} /> Play
              </button>
            </div>
          </div>

        </div>

        {/* Keyboard Area */}
        <div className="h-48 bg-white flex relative border-t-8 border-neutral-800 shadow-[inset_0_10px_20px_rgba(0,0,0,0.5)]">
           <Keyboard onNotesChange={setActiveNotes} />
        </div>

      </div>
    </div>
  );
}

export default App;
