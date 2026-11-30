import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES, Note, getNote, updateNote, deleteNote, formatTime } from '../../storage';
import TrimPlayer from '../../components/TrimPlayer';

const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const DARK = '#0F1A33';
const GREY = '#5A6480';

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [note, setNote] = useState<Note | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);


  useEffect(() => {
    getNote(id).then((found) => {
      if (found) {
        setNote(found);
        setName(found.name);
        setDescription(found.description);
        setCategory(found.category);
      }
    });
  }, [id]);

  const onSave = async () => {
    if (!note) return;
    await updateNote({
      ...note,
      name: name.trim() || note.name, 
      description: description.trim(),
      category,
      trimStart,
      trimEnd,
    });
    router.back();
  };

  const onDelete = () => {
    Alert.alert('Delete recording?', note?.name, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(id);
          router.back();
        },
      },
    ]);
  };

  if (!note) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={26} color={DARK} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit recording</Text>
        <Pressable onPress={onDelete} hitSlop={10}>
          <Ionicons name="trash-outline" size={24} color="#D93636" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      
        <View style={styles.infoCard}>
          <Ionicons name="calendar-outline" size={18} color={BLUE} />
          <Text style={styles.infoText}>{new Date(note.createdAt).toLocaleString()}</Text>
          <Ionicons name="time-outline" size={18} color={BLUE} style={{ marginLeft: 16 }} />
          <Text style={styles.infoText}>{formatTime(note.duration)}</Text>
        </View>

      
        <TrimPlayer
          uri={note.uri}
          duration={note.duration}
          trimStart={trimStart}
          trimEnd={trimEnd}
          onTrimChange={(start, end) => {
            setTrimStart(start);
            setTrimEnd(end);
          }}
        />

        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Give it a name"
          maxLength={60}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          placeholder="What is this recording about?"
          multiline
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => {
            const active = c === category;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Pressable style={styles.saveButton} onPress={onSave}>
        <Text style={styles.saveText}>Save</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white' },
  header: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: DARK },
  content: { padding: 20, paddingBottom: 40 },
  infoCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: LIGHT_BLUE,
    padding: 14, borderRadius: 12,
  },
  infoText: { marginLeft: 6, color: DARK, fontSize: 14 },
  playerPlaceholder: {
    alignItems: 'center', justifyContent: 'center', height: 110, marginTop: 16,
    borderRadius: 12, borderWidth: 1, borderColor: LIGHT_BLUE, borderStyle: 'dashed',
  },
  label: { marginTop: 20, marginBottom: 8, fontSize: 14, fontWeight: '600', color: GREY },
  input: {
    borderWidth: 1, borderColor: '#D5DDF0', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: DARK,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: LIGHT_BLUE },
  chipActive: { backgroundColor: BLUE },
  chipText: { color: BLUE, fontWeight: '600' },
  chipTextActive: { color: 'white' },
  saveButton: {
    backgroundColor: BLUE, margin: 20, marginBottom: 36, paddingVertical: 16,
    borderRadius: 14, alignItems: 'center',
  },
  saveText: { color: 'white', fontSize: 17, fontWeight: '700' },
});