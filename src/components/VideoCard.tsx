import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, Text, View } from 'react-native';
import { haptic } from '../lib/haptics';
import type { VideoLink } from '../lib/videos';
import { colors, radius } from '../theme';
import { Card, H2, Muted, PressableScale } from './ui';

const YT_RED = '#FF0033';

/** Buka tautan video — di Android/iOS otomatis membuka aplikasi YouTube bila terpasang. */
export async function openVideo(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    // tidak ada aplikasi yang bisa membuka tautan
  }
}

export function VideoRow({ v, emoji }: { v: VideoLink; emoji?: string }) {
  return (
    <PressableScale
      accessibilityRole="link"
      accessibilityLabel={`${v.label}, buka YouTube`}
      onPress={() => {
        haptic.tap();
        void openVideo(v.url);
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}
    >
      <View style={{ width: 56, height: 40, borderRadius: radius.sm + 2, backgroundColor: '#FFE4E8', alignItems: 'center', justifyContent: 'center' }}>
        {emoji ? <Text style={{ fontSize: 20 }}>{emoji}</Text> : <Ionicons name="play" size={20} color={YT_RED} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={2}>
          {v.label.charAt(0).toUpperCase() + v.label.slice(1)}
        </Text>
        <Muted>{v.hint}</Muted>
      </View>
      <Ionicons name="logo-youtube" size={22} color={YT_RED} />
    </PressableScale>
  );
}

export function VideoCard({ title, videos, note }: { title: string; videos: VideoLink[]; note?: string }) {
  return (
    <Card>
      <H2>{title}</H2>
      {videos.map((v) => (
        <VideoRow key={v.url} v={v} />
      ))}
      {note && <Muted style={{ fontSize: 12 }}>{note}</Muted>}
    </Card>
  );
}
