import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, FlatList, TextInput, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { loadNotes, formatTime, Note, CATEGORIES } from '../storage';

const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const DARK = '#0F1A33';
const GREY = '#5A6480';

type SortType = 'newest' | 'oldest' | 'longest' | 'shortest';

const SORTS: { key: SortType; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
  { key: 'longest', label: 'Longest' },
  { key: 'shortest', label: 'Shortest' },
];

type Props = {
  visible: boolean;
  onClose: () => void;
};


const lengthOf = (n: Note) => n.trimEnd - n.trimStart;

export default function RecordingsMenu({ visible, onClose }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<SortType>('newest');

 
  useEffect(() => {
    if (visible) {
      loadNotes().then(setNotes);
    }
  }, [visible]);

 
  const text = query.trim().toLowerCase();

  const visibleNotes = notes
    .filter((n) =>
      text === '' ||
      n.name.toLowerCase().includes(text) ||
      n.description.toLowerCase().includes(text)
    )
    .filter((n) => category === 'All' || n.category === category)
    .sort((a, b) => {
      if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sort === 'longest') return lengthOf(b) - lengthOf(a);
      return lengthOf(a) - lengthOf(b); // shortest
    });

  const isFiltering = text !== '' || category !== 'All';

  const toggleSearch = () => {
    if (searchOpen) setQuery('');
    setSearchOpen(!searchOpen);
  };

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
          <View style={styles.categoryTag}>
            <Text style={styles.categoryTagText}>{item.category}</Text>
          </View>
        </View>

        <Text style={styles.duration}>{formatTime(lengthOf(item))}</Text>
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
              <Text style={styles.count}>
                {isFiltering ? `${visibleNotes.length} of ${notes.length}` : `${notes.length} saved`}
              </Text>
            </View>
            <View style={styles.headerIcons}>
              <Pressable onPress={toggleSearch} hitSlop={10}>
                <Ionicons name={searchOpen ? 'search' : 'search-outline'} size={24} color={searchOpen ? BLUE : DARK} />
              </Pressable>
              <Pressable onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={26} color={DARK} />
              </Pressable>
            </View>
          </View>

         
          {searchOpen && (
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={GREY} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="Search by name or description"
                autoFocus
              />
              {query !== '' && (
                <Pressable onPress={() => setQuery('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color={GREY} />
                </Pressable>
              )}
            </View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipRow}>
            {['All', ...CATEGORIES].map((c) => {
              const active = c === category;
              return (
                <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

        
          <View style={styles.sortRow}>
            <Ionicons n ame="swap-vertical" size={16} color={GREY} />
            {SORTS.map((s) => {
             const active = s.key === sort;
              return (
                <Pressable key={s.key} onPress={() => setSort(s.key)} style={[styles.sortChip, active && styles.sortChipActive]}>
                  <Text style={[styles.sortText, active && styles.sortTextActive]}>{s.label}</Text>
                </Pressable>
              );
            })}
          </View>

        
          <FlatList
            data={visibleNotes}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 40 }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name={notes.length === 0 ? 'mic-off-outline' : 'search-outline'} size={40} color={GREY} />
                <Text style={styles.emptyText}>
                  {notes.length === 0
                    ? 'No recordings yet.\nTap the blue circle to start.'
                    : 'No recordings match.\nTry another word or category.'}
                </Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  headerIcons: { flexDirection: 'row', gap: 18, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: DARK },
  count: { fontSize: 13, color: GREY, marginTop: 2 },

  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: '#D5DDF0', borderRadius: 12,
    paddingHorizontal: 12, marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: DARK },

  chipScroll: { flexGrow: 0, marginBottom: 10 },
  chipRow: { gap: 8 },
  chip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 18, backgroundColor: LIGHT_BLUE },
  chipActive: { backgroundColor: BLUE },
  chipText: { color: BLUE, fontWeight: '600', fontSize: 13 },
  chipTextActive: { color: 'white' },

  sortRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  sortChip: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: 12, borderWidth: 1, borderColor: '#D5DDF0' },
  sortChipActive: { borderColor: BLUE, backgroundColor: LIGHT_BLUE },
  sortText: { fontSize: 12, color: GREY },
  sortTextActive: { color: BLUE, fontWeight: '600' },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: LIGHT_BLUE, borderRadius: 12, padding: 12, marginBottom: 10,
  },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: DARK },
  meta: { fontSize: 12, color: GREY, marginTop: 2 },
  categoryTag: { alignSelf: 'flex-start', backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6 },
  categoryTagText: { fontSize: 11, color: BLUE, fontWeight: '600' },
  duration: { fontSize: 14, fontWeight: '600', color: BLUE, fontVariant: ['tabular-nums'] },

  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { textAlign: 'center', color: GREY, marginTop: 10, lineHeight: 20 },
});