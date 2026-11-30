import { useEffect, useRef, useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, ActivityIndicator, Linking, Animated, Alert, AppState, StatusBar,
} from 'react-native';
import {
  AudioModule, setAudioModeAsync, useAudioRecorder, useAudioRecorderState, RecordingPresets,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { loadNotes, saveNotes, formatTime, Note } from '../storage';
import RecordingsMenu from '../components/RecordingsMenu';

const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const DARK = '#0F1A33';

export default function Index() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [holding, setHolding] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [discreet, setDiscreet] = useState(false); // step 11

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const isRecording = recorderState.isRecording;

  const pulse = useRef(new Animated.Value(1)).current;
  const startPromise = useRef<Promise<void> | null>(null);
  const lastTap = useRef(0);

  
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

 
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        setUnlocked(false);
        setMenuOpen(false);
      }
    });
    return () => sub.remove();
  }, []);

 
  const openMenu = async () => {
    if (unlocked) {
      setMenuOpen(true);
      return;
    }
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) {
      setMenuOpen(true);
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock your recordings',
      cancelLabel: 'Cancel',
    });
    if (result.success) {
      setUnlocked(true);
      setMenuOpen(true);
    }
  };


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


  const showSaved = (message: string) => {
    setSavedMessage(message);
    setTimeout(() => setSavedMessage(''), 2000);
  };

  
  const startRecording = async () => {
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  // openEditor = true  -> go to the Edit screen
  // openEditor = false -> just save and show "saved"

  const stopRecording = async (openEditor: boolean) => {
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

    if (openEditor) {
      router.push({ pathname: '/edit/[id]', params: { id } });
    } else {
      showSaved(`${note.name} saved`);
    }
  };

  const onRecordPress = () => (isRecording ? stopRecording(true) : startRecording());

 
  const onHoldStart = () => {
    setHolding(true);
    startPromise.current = startRecording();
  };

  const onHoldEnd = async () => {
    setHolding(false);
    if (startPromise.current) await startPromise.current;
    startPromise.current = null;
    await stopRecording(false);
  };

  // double-tap in discreet mode
  const onDiscreetTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
   
      lastTap.current = 0;
      if (isRecording) {
        stopRecording(false); 
      } else {
        startRecording();
      }
    } else {
      lastTap.current = now;
    }
  };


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


  if (discreet) {
    return (
      <Pressable style={styles.discreetScreen} onPress={onDiscreetTap}>
        <StatusBar barStyle="light-content" />

        <View style={styles.discreetTop}>
          {/* Tap to leave discreet mode */}
          <Pressable onPress={() => setDiscreet(false)} hitSlop={16}>
            <Ionicons name="eye-off" size={20} color="#2A3245" />
          </Pressable>

          {isRecording && (
            <View style={styles.discreetStatus}>
              <View style={styles.discreetDot} />
              <Text style={styles.discreetTime}>{formatTime(recorderState.durationMillis / 1000)}</Text>
            </View>
          )}
        </View>

        <Text style={styles.discreetHint}>
          {isRecording ? 'Double-tap to stop' : 'Double-tap to record'}
        </Text>

        {savedMessage !== '' && <Text style={styles.discreetSaved}>{savedMessage}</Text>}
      </Pressable>
    );
  }


  const hint = holding
    ? 'Recording… let go to save'
    : isRecording
    ? 'Recording… tap to stop'
    : 'Tap to record';

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <Pressable hitSlop={10} onPress={openMenu} style={styles.menuButton}>
          <Ionicons name="menu" size={28} color={DARK} />
          <View style={styles.lockBadge}>
            <Ionicons name={unlocked ? 'lock-open' : 'lock-closed'} size={10} color="white" />
          </View>
        </Pressable>
        <Text style={styles.headerTitle}>Voice Journal</Text>
       
        <Pressable hitSlop={10} onPress={() => setDiscreet(true)} disabled={holding}>
          <Ionicons name="eye-off-outline" size={24} color={DARK} />
        </Pressable>
      </View>

      {savedMessage !== '' && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={18} color="white" />
          <Text style={styles.toastText}>{savedMessage}</Text>
        </View>
      )}

      <View style={styles.middle}>
        <Text style={styles.timer}>{formatTime(isRecording ? recorderState.durationMillis / 1000 : 0)}</Text>

        <View style={styles.circleArea}>
          <Animated.View style={[styles.ring, { transform: [{ scale: pulse }] }]} />
          <Pressable onPress={onRecordPress} style={styles.recordButton} disabled={holding}>
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={56} color="white" />
          </Pressable>
        </View>

        <Text style={styles.hint}>{hint}</Text>
      </View>

      {(!isRecording || holding) && (
        <View style={styles.bubbleArea}>
          {holding && <Text style={styles.bubbleLabel}>Release to save</Text>}
          <Pressable
            onPressIn={onHoldStart}
            onPressOut={onHoldEnd}
            style={[styles.bubble, holding && styles.bubbleActive]}
          >
            <Ionicons name="mic" size={26} color={holding ? 'white' : BLUE} />
          </Pressable>
          {!holding && <Text style={styles.bubbleHint}>Hold</Text>}
        </View>
      )}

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
  menuButton: { width: 28, height: 28 },
  lockBadge: {
    position: 'absolute', right: -6, bottom: -4, width: 16, height: 16, borderRadius: 8,
    backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'white',
  },

  toast: {
    position: 'absolute', top: 110, alignSelf: 'center', zIndex: 10,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: DARK, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20,
  },
  toastText: { color: 'white', fontWeight: '600' },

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

  bubbleArea: { position: 'absolute', right: 24, bottom: 40, alignItems: 'center' },
  bubble: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: 'white',
    borderWidth: 2, borderColor: BLUE, alignItems: 'center', justifyContent: 'center',
    elevation: 4, shadowColor: BLUE, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  bubbleActive: { backgroundColor: BLUE, transform: [{ scale: 1.25 }] },
  bubbleHint: { marginTop: 6, fontSize: 12, color: '#5A6480' },
  bubbleLabel: { marginBottom: 10, fontSize: 12, fontWeight: '600', color: BLUE },

  // Step 11: discreet mode
  discreetScreen: { flex: 1, backgroundColor: '#05070D', paddingTop: 56, paddingHorizontal: 20 },
  discreetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discreetStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  discreetDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#1B2A55' },
  discreetTime: { color: '#2A3245', fontSize: 12, fontVariant: ['tabular-nums'] },
  discreetHint: { position: 'absolute', bottom: 40, alignSelf: 'center', color: '#1A2030', fontSize: 12 },
  discreetSaved: { position: 'absolute', bottom: 64, alignSelf: 'center', color: '#2A3245', fontSize: 12 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'white' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8, color: DARK },
  text: { fontSize: 16, textAlign: 'center', color: '#555', marginBottom: 24 },
  button: { backgroundColor: BLUE, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 12, marginBottom: 12 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  link: { color: BLUE, fontSize: 15 },
});