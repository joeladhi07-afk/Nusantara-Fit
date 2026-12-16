import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useStore } from '../../store';
import { colors } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={typeof color === 'string' ? color : colors.muted} size={size} />;

export default function TabsLayout() {
  const profile = useStore((s) => s.profile);
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerTitleStyle: { fontWeight: '800', color: colors.text },
        headerStyle: { backgroundColor: colors.card },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Beranda', headerTitle: 'NusantaraFit', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="resep" options={{ title: 'Resep', headerTitle: 'Resep Sehat Nusantara', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen name="olahraga" options={{ title: 'Olahraga', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="jurnal" options={{ title: 'Jurnal', headerTitle: 'Jurnal Harian', tabBarIcon: icon('journal') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
