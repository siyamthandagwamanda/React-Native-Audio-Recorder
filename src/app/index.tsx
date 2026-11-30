import { AudioModule, setAudioModeAsync } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

 // null = still checking, true = allowed, false = denied
export default function App() {
 
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)

  const askPermission = async () => {
    const { granted } = await AudioModule.requestRecordingPermissionsAsync();
    setHasPermission(granted);

    if (granted) {
      await setAudioModeAsync({
        allowsRecording: true,     
        playsInSilentMode: true,   
      });
    }
  };

  // Runs once when the app opens
  useEffect(() => {
    askPermission();
  }, []);

  //waiting for an answer
  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#5B3FD9" />
      </View>
    );
  }

  //User said no
  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Microphone access needed</Text>
        <Text style={styles.text}>
          Voice Journal needs your microphone to record notes.
        </Text>
        <Pressable style={styles.button} onPress={askPermission}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openSettings()}>
          <Text style={styles.link}>Open phone settings</Text>
        </Pressable>
      </View>
    );
  }

  //User said yes
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Voice Journal </Text>
      <Text style={styles.text}>Microphone ready ✅</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F7F5FF' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8, color: '#1E1B2E' },
  text: { fontSize: 16, textAlign: 'center', color: '#555', marginBottom: 24 },
  button: { backgroundColor: '#5B3FD9', paddingVertical: 12, paddingHorizontal: 32, borderRadius: 12, marginBottom: 12 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  link: { color: '#5B3FD9', fontSize: 15 },
});