import localforage from 'localforage';

export interface SavedSong {
  id: string;
  name: string;
  dateAdded: number;
  duration: number;
  notes: { note: string, startTime: number, duration: number }[];
  audioBlob?: Blob; // Optional if we want to play the actual file back, but notes are enough for MVP game
}

// Initialize stores
localforage.config({
  name: 'JulesToneApp',
  storeName: 'songs_library'
});

export const saveSong = async (song: Omit<SavedSong, 'id' | 'dateAdded'>): Promise<SavedSong> => {
  const id = crypto.randomUUID();
  const newSong: SavedSong = {
    ...song,
    id,
    dateAdded: Date.now()
  };

  await localforage.setItem(id, newSong);
  return newSong;
};

export const getSongs = async (): Promise<SavedSong[]> => {
  const songs: SavedSong[] = [];
  await localforage.iterate((value: SavedSong) => {
    songs.push(value);
  });
  return songs.sort((a, b) => b.dateAdded - a.dateAdded);
};

export const deleteSong = async (id: string): Promise<void> => {
  await localforage.removeItem(id);
};

export const getSong = async (id: string): Promise<SavedSong | null> => {
  return await localforage.getItem<SavedSong>(id);
};
