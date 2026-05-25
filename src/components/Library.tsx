import { useState, useEffect, useCallback } from 'react';
import { getSongs, deleteSong } from '../utils/storage';
import type { SavedSong } from '../utils/storage';
import { Trash2, Play, Settings } from 'lucide-react';

interface LibraryProps {
  onSelectSong: (song: SavedSong, mode: 'practice' | 'game') => void;
}

export default function Library({ onSelectSong }: LibraryProps) {
  const [songs, setSongs] = useState<SavedSong[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSongs = useCallback(async () => {
    setLoading(true);
    const loaded = await getSongs();
    setSongs(loaded);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSongs();
  }, [loadSongs]);

  const handleDelete = async (id: string) => {
    if (confirm('Delete this song?')) {
      await deleteSong(id);
      await loadSongs();
    }
  };

  if (loading) {
    return <div className="p-4 text-center">Loading library...</div>;
  }

  if (songs.length === 0) {
    return <div className="p-4 text-center opacity-70 italic">No songs saved yet. Go to Upload to add some!</div>;
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto w-full text-sm">
      <div className="font-bold border-b border-neutral-700 pb-2 mb-2">SAVED SONGS</div>
      {songs.map(song => (
        <div key={song.id} className="flex items-center justify-between p-2 hover:bg-[#7b8e7b] rounded border border-transparent hover:border-[#4a5a4a] transition-colors group">
          <div className="truncate pr-2 font-medium">
            {song.name}
            <div className="text-[10px] opacity-70 font-normal">
              {song.notes.length} notes • {Math.round(song.duration)}s
            </div>
          </div>
          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => onSelectSong(song, 'practice')} className="p-1 hover:bg-[#5b6a5b] rounded text-white" title="Practice">
              <Settings size={14} />
            </button>
            <button onClick={() => onSelectSong(song, 'game')} className="p-1 hover:bg-neutral-800 rounded text-red-400" title="Play Game">
              <Play size={14} />
            </button>
            <button onClick={() => handleDelete(song.id)} className="p-1 hover:bg-neutral-800 rounded text-neutral-400" title="Delete">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
