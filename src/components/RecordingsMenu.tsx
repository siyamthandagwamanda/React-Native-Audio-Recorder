import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, FlatList } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { loadNotes, formatTime, Note } from '../storage';

const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const DARK = '#0F1A33';
const GREY = '#5A6480';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function RecordingsMenu({ visible, onClose }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);

  // Reload every time the menu opens, so new/edited recordings show up
  useEffect(() => {
    if (visible) {
      loadNotes().then((list) => {

        const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setNotes(sorted);
      });
    }
  }, [visible]);

  const openNote = (id: string) => {
    onClose();
    router.push({ pathname: '/edit/[id]', params: { id } });
  };

  const renderItem = ({ item }: { item: Note }) => {
    const date = new Date(item.createdAt);
    return (
      <Pressable style={styles.row} onPress={() => openNote(item.id)}>
        <View style={styles.iconCircle}>
          <Ionicons name="mic" size={20} color={BLUE} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.meta}>
            {date.toLocaleDateString()} · {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        </View>

     
        <Text style={styles.duration}>{formatTime(item.trimEnd - item.trimStart)}</Text>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
      
        <View style={styles.panel}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>My recordings</Text>
              <Text style={styles.count}>{notes.length} saved</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={26} color={DARK} />
            </Pressable>
          </View>

          <FlatList
            data={notes}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 40 }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="mic-off-outline" size={40} color={GREY} />
                <Text style={styles.emptyText}>No recordings yet.{'\n'}Tap the blue circle to start.</Text>
              </View>
            }
          />
        </View>

       
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(15, 26, 51, 0.4)' },
  panel: { width: '85%', backgroundColor: 'white', paddingTop: 56, paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '700', color: DARK },
  count: { fontSize: 13, color: GREY, marginTop: 2 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: LIGHT_BLUE, borderRadius: 12, padding: 12, marginBottom: 10,
  },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: DARK },
  meta: { fontSize: 12, color: GREY, marginTop: 2 },
  categoryChip: { alignSelf: 'flex-start', backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6 },
  categoryText: { fontSize: 11, color: BLUE, fontWeight: '600' },
  duration: { fontSize: 14, fontWeight: '600', color: BLUE, fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { textAlign: 'center', color: GREY, marginTop: 10, lineHeight: 20 },
});