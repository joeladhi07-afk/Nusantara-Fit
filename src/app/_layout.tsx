import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '../components/Toast';
import { useReminderSync } from '../lib/notifications';
import { useStore } from '../store';
import { colors } from '../theme';

function ReminderSync() {
  useReminderSync();
  return null;
}

export default function RootLayout() {
  const hydrated = useStore((s) => s.hydrated);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ReminderSync />
      <Stack
        screenOptions={{
          headerTintColor: colors.primaryDark,
          headerTitleStyle: { fontWeight: '800', color: colors.text },
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ title: 'Profil Saya', headerBackVisible: false }} />
        <Stack.Screen name="resep/[id]" options={{ title: 'Resep' }} />
        <Stack.Screen name="program/[id]" options={{ title: 'Program Latihan' }} />
        <Stack.Screen name="gerakan/[id]" options={{ title: 'Gerakan' }} />
        <Stack.Screen name="latihan" options={{ title: 'Latihan', headerBackVisible: true }} />
        <Stack.Screen name="rencana-makan" options={{ title: 'Rencana Makan Mingguan' }} />
        <Stack.Screen name="tambah-makanan" options={{ title: 'Catat Makanan', presentation: 'modal' }} />
        <Stack.Screen name="pengingat" options={{ title: 'Pengingat' }} />
      </Stack>
      <ToastHost />
    </SafeAreaProvider>
  );
}
