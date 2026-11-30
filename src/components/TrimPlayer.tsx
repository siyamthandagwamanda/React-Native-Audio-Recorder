import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, GestureResponderEvent } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { formatTime } from '../storage';

const BLUE = '#1E5EFF';
const LIGHT_BLUE = '#EAF1FF';
const NAVY = '#0B2A88';
const DARK = '#0F1A33';
const GREY = '#5A6480';

type Props = {
  uri: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  onTrimChange: (start: number, end: number) => void;
};


const round = (n: number) => Math.round(n * 10) / 10;

export default function TrimPlayer({ uri, duration, trimStart, trimEnd, onTrimChange }: Props) {
 
  const player = useAudioPlayer({ uri }, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const [barWidth, setBarWidth] = useState(0);

  const total = status.duration > 0 ? status.duration : duration; 
  const current = status.currentTime;
  const end = Math.min(trimEnd, total);


  useEffect(() => {
    setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
  }, []);


  useEffect(() => {
    if (status.playing && current >= end) {
      player.pause();
      player.seekTo(trimStart);
    }
  }, [current, status.playing]);

  const togglePlay = async () => {
    if (status.playing) {
      player.pause();
      return;
    }

    if (current < trimStart || current >= end - 0.2) {
      await player.seekTo(trimStart);
    }
    player.play();
  };


  const seek = (seconds: number) => player.seekTo(Math.max(trimStart, Math.min(seconds, end)));


  const onBarPress = (e: GestureResponderEvent) => {
    if (barWidth > 0) seek((e.nativeEvent.locationX / barWidth) * total);
  };

  const setStartHere = () => {
    if (current >= end - 1) {
      Alert.alert('Too close', 'The start must be at least 1 second before the end.');
      return;
    }
    onTrimChange(round(current), trimEnd);
  };

  const setEndHere = () => {
    if (current <= trimStart + 1) {
      Alert.alert('Too close', 'The end must be at least 1 second after the start.');
      return;
    }
    onTrimChange(trimStart, round(current));
  };

  const resetTrim = () => onTrimChange(0, round(total));

  const pct = (s: number) => (total > 0 ? (s / total) * 100 : 0);

  return (
    <View style={styles.card}>
      {/* Progress bar: grey = cut away, blue = kept, dot = where you are */}
      <Pressable
        style={styles.track}
        onPress={onBarPress}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        hitSlop={{ top: 14, bottom: 14 }}
      >
        <View pointerEvents="none" style={[styles.kept, { left: `${pct(trimStart)}%`, width: `${pct(end - trimStart)}%` }]} />
        <View pointerEvents="none" style={[styles.thumb, { left: `${pct(current)}%` }]} />
      </Pressable>

      <View style={styles.timeRow}>
        <Text style={styles.time}>{formatTime(current)}</Text>
        <Text style={styles.time}>{formatTime(total)}</Text>
      </View>

  
      <View style={styles.controls}>
        <Pressable onPress={() => seek(current - 5)} hitSlop={10}>
          <Ionicons name="play-back" size={28} color={BLUE} />
        </Pressable>
        <Pressable onPress={togglePlay} style={styles.playButton}>
          <Ionicons name={status.playing ? 'pause' : 'play'} size={34} color="white" />
        </Pressable>
        <Pressable onPress={() => seek(current + 5)} hitSlop={10}>
          <Ionicons name="play-forward" size={28} color={BLUE} />
        </Pressable>
      </View>

     
      <Text style={styles.keepText}>
        Keeping {formatTime(trimStart)} – {formatTime(end)} ({formatTime(end - trimStart)})
      </Text>
      <View style={styles.trimRow}>
        <Pressable style={styles.trimButton} onPress={setStartHere}>
          <Ionicons name="flag-outline" size={16} color={BLUE} />
          <Text style={styles.trimText}>Set start</Text>
        </Pressable>
        <Pressable style={styles.trimButton} onPress={setEndHere}>
          <Ionicons name="flag" size={16} color={BLUE} />
          <Text style={styles.trimText}>Set end</Text>
        </Pressable>
        <Pressable style={styles.trimButton} onPress={resetTrim}>
          <Ionicons name="refresh" size={16} color={BLUE} />
          <Text style={styles.trimText}>Reset</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 16, padding: 16, borderRadius: 14, backgroundColor: 'white', borderWidth: 1, borderColor: LIGHT_BLUE },
  track: { height: 6, borderRadius: 3, backgroundColor: '#D5DDF0', marginVertical: 12, justifyContent: 'center' },
  kept: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: BLUE },
  thumb: {
    position: 'absolute', width: 16, height: 16, borderRadius: 8, marginLeft: -8,
    backgroundColor: NAVY, borderWidth: 2, borderColor: 'white',
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: GREY, fontSize: 13, fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36, marginVertical: 12 },
  playButton: { width: 64, height: 64, borderRadius: 32, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  keepText: { textAlign: 'center', color: DARK, fontSize: 13, marginBottom: 10 },
  trimRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  trimButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 10, backgroundColor: LIGHT_BLUE,
  },
  trimText: { color: BLUE, fontWeight: '600', fontSize: 13 },
});