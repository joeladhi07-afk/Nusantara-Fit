@AGENTS.md

## Proyek: NusantaraFit

- Aplikasi mobile diet & olahraga untuk pengguna Indonesia. Semua teks UI dalam Bahasa Indonesia.
- Expo SDK 58 + Expo Router (`src/app/`), TypeScript, zustand + AsyncStorage. Tab bawah memakai `Tabs` dari `expo-router/js-tabs`.
- Node 24 ada di `%LOCALAPPDATA%\nodejs-24`; PATH sistem masih Node 20, jadi awali perintah dengan `$env:Path="$env:LOCALAPPDATA\nodejs-24;$env:Path"` (atau `. .\scripts\node24.ps1`).
- Kontrak data di `src/types.ts`; data statis di `src/data/` (ditulis agent `ahli-gizi` & `pelatih-fitness`).
- Dialog: pakai `notify`/`confirm` dari `src/lib/dialog.ts` (Alert RN tidak tampil di web). Navigasi kembali: `goBack` dari `src/lib/nav.ts`.
- Sebelum selesai: `npx tsc --noEmit` dan `npx expo-doctor`.
