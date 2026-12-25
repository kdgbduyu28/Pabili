import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, Text, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Notifier } from '../components/Notifier';
import { Overlays } from '../components/Overlays';
import { Watcher } from '../components/Watcher';
import { setLang, t } from '../i18n';
import { installErrorReporting, reportError } from '../lib/report';
import { registerServiceWorker } from '../lib/sw';
import { NOTIFICATIONS_SUPPORTED } from '../lib/push';
import { useShop } from '../store/useShop';
import { C, Scheme, setScheme } from '../theme';

installErrorReporting();

export default function RootLayout() {
  useEffect(registerServiceWorker, []);
  const system = useColorScheme();
  // Older saved settings have no theme field yet.
  const pref = useShop((s) => s.settings.theme) ?? 'system';
  const lang = useShop((s) => s.settings.lang) ?? 'en';
  const scheme: Scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  // Swap palette and language before anything below renders; the key re-renders
  // the whole app so every screen and cached style picks up the change.
  setScheme(scheme);
  setLang(lang);
  // Screen readers pick their voice from the page language.
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = lang;
  }, [lang]);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: C.primary, background: C.bg, card: C.card, text: C.text, border: C.line },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navTheme}>
          <View key={`${scheme}-${lang}`} style={{ flex: 1, backgroundColor: C.bg }}>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="search" options={{ animation: 'fade' }} />
            </Stack>
            <Overlays />
            <Watcher />
            {NOTIFICATIONS_SUPPORTED && <Notifier />}
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Shown instead of the app when a screen throws while rendering. Uses the palette and
 *  language the layout last set, since the providers above it are gone at this point. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => reportError(error), [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.bg }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: C.text, textAlign: 'center' }}>
        {t('Something went wrong')}
      </Text>
      <Text style={{ marginTop: 8, fontSize: 15, color: C.muted, textAlign: 'center', maxWidth: 360 }}>
        {t('This screen hit an error. Try again, and if it keeps happening, restart the app.')}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={({ pressed }) => ({ marginTop: 20, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999, backgroundColor: C.primary, opacity: pressed ? 0.85 : 1 })}
      >
        <Text style={{ color: C.onColor, fontSize: 16, fontWeight: '600' }}>{t('Retry')}</Text>
      </Pressable>
    </View>
  );
}
