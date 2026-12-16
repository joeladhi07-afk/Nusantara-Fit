import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../../lib/haptics';
import { useStore } from '../../store';
import { colors } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Ikon terisi saat tab aktif, garis saat tidak aktif. */
const icon =
  (name: IconName) =>
  ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? name : (`${name}-outline` as IconName)} color={typeof color === 'string' ? color : colors.muted} size={size - 1} />
  );

export default function TabsLayout() {
  const profile = useStore((s) => s.profile);
  const insets = useSafeAreaInsets();
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenListeners={{ tabPress: () => haptic.select() }}
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#8A94A0',
        headerTitleStyle: { fontWeight: '800', color: colors.text, fontSize: 19 },
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 8,
          backgroundColor: colors.card,
          borderTopColor: colors.cardBorder,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Beranda', headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="resep" options={{ title: 'Resep', headerTitle: 'Resep Sehat Nusantara', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen name="olahraga" options={{ title: 'Olahraga', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="jurnal" options={{ title: 'Jurnal', headerTitle: 'Jurnal Harian', tabBarIcon: icon('journal') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
