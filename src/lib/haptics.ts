// Getaran ringan sebagai umpan balik sentuhan. Diam saja di web / perangkat yang tidak mendukung.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const native = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptic = {
  tap: () => native && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  select: () => native && void Haptics.selectionAsync().catch(() => {}),
  success: () => native && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => native && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
