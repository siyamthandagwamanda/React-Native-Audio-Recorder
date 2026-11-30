import AsyncStorage from '@react-native-async-storage/async-storage';

export type Note = {
  id: string;
  name: string;
  description: string;
  category: string;
  uri: string;
  duration: number;    
  createdAt: string;   
  trimStart: number;   
  trimEnd: number;     
};

const KEY = 'voice_notes';

export async function loadNotes(): Promise<Note[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveNotes(notes: Note[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(notes));
}


export function formatTime(totalSeconds: number) {
  const s = Math.floor(totalSeconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}