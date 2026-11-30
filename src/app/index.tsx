import { Ionicons } from '@expo/vector-icons';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync, useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatTime, loadNotes, Note, saveNotes } from '../storage';
import { router } from 'expo-router';
import RecordingsMenu from '../components/RecordingsMenu';


const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const DARK = '#0F1A33';

export default function Index() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false); 

 
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const isRecording = recorderState.isRecording;

  
  const pulse = useRef(new Animated.Value(1)).current;

  // permission
  const askPermission = async () => {
    const { granted } = await AudioModule.requestRecordingPermissionsAsync();
    setHasPermission(granted);
    if (granted) {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    }
  };

  useEffect(() => {
    askPermission();
  }, []);

  // Pulse while recording
  useEffect(() => {
    if (isRecording) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulse.setValue(1);
    }
  }, [isRecording]);

  // record 
  const startRecording = async () => {
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stopRecording = async () => {
  
    const seconds = Math.round(recorderState.durationMillis / 1000);
    await recorder.stop();

    if (!recorder.uri || seconds < 1) {
      Alert.alert('Too short', 'Hold on a bit longer to record.');
      return;
    }

  
    const id = Date.now().toString();
    const newUri = FileSystem.documentDirectory + id + '.m4a';
    await FileSystem.moveAsync({ from: recorder.uri, to: newUri });

  
    const notes = await loadNotes();
    const note: Note = {
      id,
      name: `Recording ${notes.length + 1}`,
      description: '',
      category: 'Personal',
      uri: newUri,
      duration: seconds,
      createdAt: new Date().toISOString(),
      trimStart: 0,
      trimEnd: seconds,
    };
    await saveNotes([note, ...notes]);

  
    router.push({ pathname: '/edit/[id]', params: { id } });
  };

  const onRecordPress = () => (isRecording ? stopRecording() : startRecording());

  // Screens
  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Microphone access needed</Text>
        <Text style={styles.text}>Voice Journal needs your microphone to record notes.</Text>
        <Pressable style={styles.button} onPress={askPermission}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openSettings()}>
          <Text style={styles.link}>Open phone settings</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>

      <View style={styles.header}>
        <Pressable hitSlop={10} onPress={() => setMenuOpen(true)}>
          <Ionicons name="menu" size={28} color={DARK} />
        </Pressable>
          <Text style={styles.headerTitle}>Voice Journal</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.middle}>
        <Text style={styles.timer}>{formatTime(isRecording ? recorderState.durationMillis / 1000 : 0)}</Text>

        <View style={styles.circleArea}>
          <Animated.View style={[styles.ring, { transform: [{ scale: pulse }] }]} />
          <Pressable onPress={onRecordPress} style={styles.recordButton}>
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={56} color="white" />
          </Pressable>
        </View>

        <Text style={styles.hint}>{isRecording ? 'Recording… tap to stop' : 'Tap to record'}</Text>
      </View>
      <RecordingsMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  header: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: DARK },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  timer: { fontSize: 48, fontWeight: '300', color: DARK, marginBottom: 32, fontVariant: ['tabular-nums'] },
  circleArea: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: LIGHT_BLUE },
  recordButton: {
    width: 140, height: 140, borderRadius: 70, backgroundColor: BLUE,
    alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: BLUE, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
  },
  hint: { marginTop: 32, fontSize: 16, color: '#5A6480' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'white' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8, color: DARK },
  text: { fontSize: 16, textAlign: 'center', color: '#555', marginBottom: 24 },
  button: { backgroundColor: BLUE, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 12, marginBottom: 12 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  link: { color: BLUE, fontSize: 15 },
});