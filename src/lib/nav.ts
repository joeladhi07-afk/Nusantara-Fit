import { router } from 'expo-router';

/** Kembali ke layar sebelumnya; bila dibuka langsung (deep link) tanpa riwayat, ke Beranda. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
