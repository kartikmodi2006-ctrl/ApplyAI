import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AnalysisProvider } from "@/context/AnalysisContext";
import { HistoryProvider } from "@/context/HistoryContext";
import { TrackerProvider } from "@/context/TrackerContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <TrackerProvider>
                <HistoryProvider>
                  <AnalysisProvider>
                    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
                      <Stack.Screen name="index" />
                      <Stack.Screen name="onboarding" />
                      <Stack.Screen name="analyzing" />
                      <Stack.Screen name="results" />
                      <Stack.Screen name="history" />
                      <Stack.Screen name="tracker" />
                      <Stack.Screen name="rewrite" />
                      <Stack.Screen name="interview" />
                      <Stack.Screen name="linkedin" />
                      <Stack.Screen name="email" />
                      <Stack.Screen name="settings" />
                      <Stack.Screen name="resume-score" />
                      <Stack.Screen name="salary" />
                      <Stack.Screen name="cover-letters" />
                    </Stack>
                  </AnalysisProvider>
                </HistoryProvider>
              </TrackerProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
