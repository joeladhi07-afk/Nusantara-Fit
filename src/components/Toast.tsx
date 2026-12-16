// Pesan singkat di bawah layar ("Tercatat ✓") — umpan balik tanpa dialog yang harus ditutup.
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../lib/haptics';
import { colors, radius } from '../theme';

type Listener = (msg: string) => void;
const listeners = new Set<Listener>();

/** Tampilkan toast dari mana saja. */
export function toast(message: string, opts: { haptic?: boolean } = {}) {
  if (opts.haptic !== false) haptic.success();
  listeners.forEach((l) => l(message));
}

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<string | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const show: Listener = (m) => {
      clearTimeout(timer.current);
      setMsg(m);
      Animated.spring(anim, { toValue: 1, useNativeDriver: Platform.OS !== 'web', speed: 20, bounciness: 8 }).start();
      timer.current = setTimeout(() => {
        Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start(() => setMsg(null));
      }, 2200);
    };
    listeners.add(show);
    return () => {
      listeners.delete(show);
      clearTimeout(timer.current);
    };
  }, [anim]);

  if (!msg) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={{
        position: 'absolute',
        left: 24,
        right: 24,
        bottom: insets.bottom + 84,
        alignItems: 'center',
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
      }}
    >
      <Text
        style={{
          backgroundColor: colors.primaryDeep,
          color: '#fff',
          fontWeight: '700',
          paddingHorizontal: 18,
          paddingVertical: 12,
          borderRadius: radius.pill,
          overflow: 'hidden',
          textAlign: 'center',
        }}
      >
        {msg}
      </Text>
    </Animated.View>
  );
}
