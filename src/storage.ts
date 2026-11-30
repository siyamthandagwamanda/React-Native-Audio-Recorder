import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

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

export const CATEGORIES = ['Personal', 'School', 'Work', 'Ideas'];

export async function getNote(id: string): Promise<Note | null> {
  const notes = await loadNotes();
  return notes.find((n) => n.id === id) ?? null;
}

export async function updateNote(updated: Note) {
  const notes = await loadNotes();
  await saveNotes(notes.map((n) => (n.id === updated.id ? updated : n)));
}

export async function deleteNote(id: string) {
  const notes = await loadNotes();
  const note = notes.find((n) => n.id === id);
  if (note) {
    await FileSystem.deleteAsync(note.uri, { idempotent: true }); 
  }
  await saveNotes(notes.filter((n) => n.id !== id));
}