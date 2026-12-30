import { isPilot } from "./src/config/firebase";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { registrationRoute } from "./src/features/auth/utils/registration";
import React, { useState, useContext, useEffect, useCallback } from "react";
import { ActivityIndicator, Text } from "react-native";
import { colors } from "./src/shared/theme/rifqTheme";
import SplashScreen from "./src/features/splash/screens/SplashScreen";
import { Provider as AuthProvider, Context as AuthContext } from "./src/features/auth/context/AuthContext";
import { LocationProvider } from "./src/shared/context/LocationContext";
import { useFonts } from "expo-font";
import { BalooBhaijaan2_400Regular } from "@expo-google-fonts/baloo-bhaijaan-2/400Regular";
import { BalooBhaijaan2_700Bold } from "@expo-google-fonts/baloo-bhaijaan-2/700Bold";
import { PetsProvider } from "./src/features/pets/context/PetsContext";
import { SOSProvider } from "./src/features/sos/context/SOSContext";
import { AdoptionProvider } from "./src/features/adoption/context/AdoptionContext";
import { LostFoundProvider } from "./src/features/lostFound/context/LostFoundContext";
import AppNavigator from "./src/navigation/AppNavigator";

function App() {
  const [splashscreen, setsplashscreen] = useState(true);
  const { state, listenToAuth } = useContext(AuthContext);
  const handleSplashFinish = useCallback(() => setsplashscreen(false), []);
  const [petFontsLoaded, petFontError] = useFonts({
    RifqRegular: BalooBhaijaan2_400Regular,
    RifqBold: BalooBhaijaan2_700Bold,
  });

  useEffect(() => listenToAuth(), [listenToAuth, state.profileAttempt]);

  if (splashscreen || (!petFontsLoaded && !petFontError)) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (state.loading || state.profileStatus === "loading") {
    return (
      <ActivityIndicator size="large" color={colors.green} accessibilityLabel="جارٍ تحميل الحساب"
        style={{ flex: 1, backgroundColor: colors.paper }} />
    );
  }

  return (
    <PetsProvider key={state.user?.uid ?? "guest"}>
      <LocationProvider>
        <SOSProvider>
          <LostFoundProvider>
            <AdoptionProvider>
              <AppNavigator user={state.user} entry={registrationRoute(state)} />
            </AdoptionProvider>
          </LostFoundProvider>
        </SOSProvider>
      </LocationProvider>
    </PetsProvider>
  );
}

export default function Root() {
  const content = (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
  if (!isPilot) return content;
  return (
    <SafeAreaProvider>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.goldTint }}>
        <Text style={{ color: colors.ink, textAlign: "center", paddingVertical: 3 }}>
          رفق · بيئة اختبار ببيانات محاكاة
        </Text>
      </SafeAreaView>
      <SafeAreaProvider>{content}</SafeAreaProvider>
    </SafeAreaProvider>
  );
}
