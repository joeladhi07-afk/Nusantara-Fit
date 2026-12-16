// Ekspor / impor file cadangan. Android & iOS: expo-file-system + lembar bagikan; web: unduh & pilih file.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { INITIAL_DATA, useStore, type BackupData } from '../store';
import { backupFileName, parseBackup, serializeBackup, type ParseResult } from './backupFormat';

function currentData(): BackupData {
  const s = useStore.getState();
  const data = {} as Record<string, unknown>;
  for (const key of Object.keys(INITIAL_DATA)) data[key] = s[key as keyof typeof s];
  return data as unknown as BackupData;
}

/** Membuat file cadangan lalu membuka lembar bagikan (WhatsApp, Drive, simpan ke File) atau mengunduhnya di web. */
export async function exportBackup(): Promise<void> {
  const json = serializeBackup(currentData());
  const name = backupFileName();

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur berbagi file tidak tersedia di perangkat ini.');
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    await file.write(json);
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Simpan cadangan NusantaraFit', UTI: 'public.json' });
  }
  useStore.getState().markBackedUp();
}

/** Memilih file cadangan dan memvalidasinya. Mengembalikan null bila pengguna membatalkan. */
export async function pickBackup(): Promise<ParseResult | null> {
  const res = await DocumentPicker.getDocumentAsync({
    // Android sering menandai .json sebagai octet-stream, jadi izinkan semua lalu validasi isinya
    type: Platform.OS === 'web' ? 'application/json' : '*/*',
    copyToCacheDirectory: true,
    base64: false,
  });
  if (res.canceled) return null;
  const asset = res.assets[0];
  const text = Platform.OS === 'web' && asset.file ? await asset.file.text() : await new File(asset.uri).text();
  return parseBackup(text, INITIAL_DATA);
}
