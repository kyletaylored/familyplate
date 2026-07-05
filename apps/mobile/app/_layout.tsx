import { useEffect, useState } from "react";
import { Stack, Redirect, SplashScreen } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SECURE_STORE_KEYS } from "@/lib/api/client";
import "../global.css";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    (async () => {
      const [serverUrl, accessToken] = await Promise.all([
        SecureStore.getItemAsync(SECURE_STORE_KEYS.SERVER_URL),
        SecureStore.getItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN),
      ]);
      setAuthenticated(Boolean(serverUrl && accessToken));
      setReady(true);
      await SplashScreen.hideAsync();
    })();
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {!authenticated ? (
        <Redirect href="/connect" />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="connect" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="kids" options={{ presentation: "fullScreenModal" }} />
        </Stack>
      )}
    </GestureHandlerRootView>
  );
}
